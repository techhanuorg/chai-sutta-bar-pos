import makeWASocket, {
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  WASocket,
} from '@whiskeysockets/baileys';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { config } from '../../config.js';
import { db } from '../../db/adapter.js';
import { isGatewayEnabled, sendViaGateway } from './gatewayClient.js';
import { handleIncomingWhatsAppMessage, normalizeIndianPhone } from './messageRouter.js';

export type WhatsAppStatus = 'DISCONNECTED' | 'QR_READY' | 'RECONNECTING' | 'CONNECTED';

let sock: WASocket | null = null;
let status: WhatsAppStatus = 'DISCONNECTED';
let latestQrDataUrl: string | null = null;
let connectedPhone: string | null = null;
let reconnectAttempts = 0;
const processedMessageIds = new Set<string>();

const AUTH_DIR = path.join(process.cwd(), '.wa_auth');

async function restoreSessionFromDb(): Promise<void> {
  try {
    const credsFile = path.join(AUTH_DIR, 'creds.json');
    if (fs.existsSync(credsFile)) return;
    const saved = await db.getWhatsAppSession();
    if (saved) {
      fs.mkdirSync(AUTH_DIR, { recursive: true });
      fs.writeFileSync(credsFile, saved, 'utf8');
      console.log('[WhatsApp] Restored session from WhatsAppSession store.');
    }
  } catch (err) {
    console.warn('[WhatsApp] Could not restore session:', (err as Error).message);
  }
}

async function persistSessionToDb(): Promise<void> {
  try {
    const credsFile = path.join(AUTH_DIR, 'creds.json');
    if (!fs.existsSync(credsFile)) return;
    const raw = fs.readFileSync(credsFile, 'utf8');
    await db.saveWhatsAppSession(raw);
  } catch (err) {
    console.warn('[WhatsApp] Could not persist session:', (err as Error).message);
  }
}

async function clearSessionEverywhere(): Promise<void> {
  fs.rmSync(AUTH_DIR, { recursive: true, force: true });
  try {
    await db.saveWhatsAppSession('');
  } catch {
    // ignore
  }
}

export function getWhatsAppState() {
  return {
    status,
    qrCode: latestQrDataUrl,
    connectedPhone,
  };
}

export async function initBaileysClient(): Promise<void> {
  try {
    if (!fs.existsSync(AUTH_DIR)) {
      fs.mkdirSync(AUTH_DIR, { recursive: true });
    }
    await restoreSessionFromDb();
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
      version,
      auth: state,
      printQRInTerminal: false,
      browser: [config.cafeName, 'Chrome', '120.0.0'],
      syncFullHistory: false,
    });

    sock.ev.on('creds.update', async () => {
      await saveCreds();
      await persistSessionToDb();
    });

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        status = 'QR_READY';
        latestQrDataUrl = await QRCode.toDataURL(qr);
      }

      if (connection === 'open') {
        status = 'CONNECTED';
        latestQrDataUrl = null;
        reconnectAttempts = 0;
        const jid = sock?.user?.id || '';
        connectedPhone = jid ? normalizeIndianPhone(jid.split(':')[0] || jid.split('@')[0]) : null;
        console.log(`[WhatsApp] Connected as ${connectedPhone || 'unknown'}`);
      }

      if (connection === 'close') {
        const statusCode = (lastDisconnect?.error as { output?: { statusCode?: number } })?.output?.statusCode;
        const reasonMsg = (lastDisconnect?.error as Error)?.message || 'unknown';
        const isCorruptOrLoggedOut =
          statusCode === DisconnectReason.loggedOut ||
          statusCode === DisconnectReason.badSession ||
          statusCode === 401;
        const isRestartOrClosed =
          statusCode === DisconnectReason.restartRequired ||
          statusCode === DisconnectReason.connectionClosed ||
          statusCode === 515 ||
          statusCode === 428;

        console.error(`[WhatsApp] Disconnected | statusCode=${statusCode ?? 'none'} | reason=${reasonMsg}`);

        if (isCorruptOrLoggedOut) {
          status = 'DISCONNECTED';
          latestQrDataUrl = null;
          connectedPhone = null;
          reconnectAttempts = 0;
          await clearSessionEverywhere();
          console.log('[WhatsApp] Session loggedOut/badSession. Wiped local + DB auth & generating fresh QR...');
          setTimeout(() => void initBaileysClient(), 1500);
        } else if (isRestartOrClosed) {
          status = 'RECONNECTING';
          await persistSessionToDb();
          console.log(`[WhatsApp] Restart/Closed (${statusCode}). Persisted creds & recreating socket in 2.5s...`);
          setTimeout(() => void initBaileysClient(), 2500);
        } else {
          status = 'RECONNECTING';
          reconnectAttempts += 1;
          const delayMs = Math.min(30000, 2000 * Math.pow(2, reconnectAttempts));
          console.log(`[WhatsApp] Connection closed (${statusCode}). Reconnecting in ${delayMs}ms...`);
          setTimeout(() => void initBaileysClient(), delayMs);
        }
      }
    });

    sock.ev.on('messages.upsert', async (m) => {
      if (m.type !== 'notify') return;
      for (const msg of m.messages) {
        if (msg.key.fromMe || !msg.key.remoteJid) continue;
        if (msg.key.remoteJid.endsWith('@g.us')) continue; // skip groups
        const msgId = msg.key.id;
        if (msgId) {
          if (processedMessageIds.has(msgId)) continue;
          processedMessageIds.add(msgId);
          if (processedMessageIds.size > 1000) {
            const first = processedMessageIds.values().next().value;
            if (first) processedMessageIds.delete(first);
          }
        }
        const text =
          msg.message?.conversation ||
          msg.message?.extendedTextMessage?.text ||
          '';

        if (msg.message?.audioMessage) {
          try {
            const buffer = (await downloadMediaMessage(msg, 'buffer', {})) as Buffer;
            await handleIncomingWhatsAppMessage(
              msg.key.remoteJid,
              '',
              msg.pushName || undefined,
              { buffer, mimeType: msg.message.audioMessage.mimetype || 'audio/ogg' }
            );
          } catch (err) {
            console.error('[WhatsApp] Audio download error:', (err as Error).message);
          }
          continue;
        }

        if (text) {
          await handleIncomingWhatsAppMessage(
            msg.key.remoteJid,
            text,
            msg.pushName || undefined
          );
        }
      }
    });
  } catch (err) {
    status = 'DISCONNECTED';
    console.error('[WhatsApp] Init error:', (err as Error).message);
  }
}

export async function sendWhatsAppMessage(to: string, text: string): Promise<void> {
  if (isGatewayEnabled()) {
    await sendViaGateway(to, text);
    return;
  }
  if (!sock || status !== 'CONNECTED') return;
  const jid = to.includes('@') ? to : `${to.replace(/\D/g, '')}@s.whatsapp.net`;
  await sock.sendMessage(jid, { text });
}

export async function logoutWhatsApp(): Promise<void> {
  try {
    if (sock) {
      await sock.logout();
    }
  } catch {
    // ignore
  }
  status = 'DISCONNECTED';
  latestQrDataUrl = null;
  connectedPhone = null;
  await clearSessionEverywhere();
}
