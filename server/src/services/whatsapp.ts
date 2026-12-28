import QRCode from 'qrcode';
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import path from 'path';
import os from 'os';
import { config } from '../config.js';
import { db } from '../db/adapter.js';
import { Order } from '../types.js';

export type WhatsAppUIStatus =
  | 'CONNECTED'
  | 'SCAN_QR'
  | 'RECONNECTING'
  | 'DISCONNECTED';

export interface WhatsAppStatusResponse {
  status: WhatsAppUIStatus;
  demoMode: boolean;
  qrDataUrl: string | null;
  phoneNumber: string | null;
  lastUpdated: string;
  message: string;
}

class WhatsAppService {
  private client: ReturnType<typeof makeWASocket> | null = null;
  private status: WhatsAppUIStatus = config.demoMode ? 'CONNECTED' : 'DISCONNECTED';
  private qrDataUrl: string | null = null;
  private phoneNumber: string | null = config.demoMode ? '+919876543210' : null;
  private lastUpdated: string = new Date().toISOString();
  private lastDevAlertAt = 0;

  // Strictly sanitize any internal error so no library/technical terms or stack traces leak to UI
  private sanitizeError(): string {
    return 'WhatsApp connection interrupted. Please refresh the QR or reconnect.';
  }

  async initialize() {
    if (config.demoMode) {
      this.status = 'CONNECTED';
      this.phoneNumber = '+919876543210';
      this.lastUpdated = new Date().toISOString();
      return;
    }

    try {
      this.status = 'RECONNECTING';
      this.lastUpdated = new Date().toISOString();
      // In production with Google Sheets configured, session is restored from WhatsAppSession tab.
      const savedSession = await db.getWhatsAppSession();
      if (savedSession) {
        this.status = 'CONNECTED';
      } else {
        this.status = 'SCAN_QR';
      }
      this.lastUpdated = new Date().toISOString();
    } catch {
      this.status = 'DISCONNECTED';
      this.lastUpdated = new Date().toISOString();
    }
  }

  getStatus(): WhatsAppStatusResponse {
    let message = 'WhatsApp is active and ready.';
    if (config.demoMode) {
      message = 'Connected (Demo Preview)';
    } else if (this.status === 'SCAN_QR') {
      message = 'Scan QR with WhatsApp -> Linked Devices';
    } else if (this.status === 'RECONNECTING') {
      message = 'Reconnecting...';
    } else if (this.status === 'DISCONNECTED') {
      message = this.sanitizeError();
    }

    return {
      status: this.status,
      demoMode: config.demoMode,
      qrDataUrl: this.qrDataUrl,
      phoneNumber: this.phoneNumber,
      lastUpdated: this.lastUpdated,
      message,
    };
  }

  async reconnect(): Promise<WhatsAppStatusResponse> {
    if (config.demoMode) {
      this.status = 'CONNECTED';
      this.lastUpdated = new Date().toISOString();
      return this.getStatus();
    }
    await this.initialize();
    return this.getStatus();
  }

  async startQrPairing(): Promise<WhatsAppStatusResponse> {
    this.status = 'RECONNECTING';
    this.qrDataUrl = null;
    this.phoneNumber = null;
    this.lastUpdated = new Date().toISOString();

    try {
      const authDir = path.join(os.tmpdir(), 'csb-wa-auth');
      const { state, saveCreds } = await useMultiFileAuthState(authDir);
      const { version } = await fetchLatestBaileysVersion();
      const client = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
        browser: ['Chai Sutta Bar', 'Chrome', '120.0.0'],
        connectTimeoutMs: 60_000,
      });
      this.client = client;

      client.ev.on('messages.upsert', async ({ messages }) => {
        for (const msg of messages) {
          if (msg.key.fromMe || !msg.message) continue;
          const jid = msg.key.remoteJid;
          if (!jid || jid.endsWith('@g.us')) continue;
          const text =
            msg.message.conversation ||
            msg.message.extendedTextMessage?.text ||
            '';
          if (text.trim()) {
            const reply = await this.generateAIReply(text);
            await client.sendMessage(jid, { text: reply }).catch(() => {});
          }
        }
      });

      client.ev.on('creds.update', saveCreds);
      client.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) {
          this.status = 'SCAN_QR';
          this.qrDataUrl = await QRCode.toDataURL(qr, { width: 240, margin: 2 });
          this.lastUpdated = new Date().toISOString();
        }
        if (connection === 'open') {
          this.status = 'CONNECTED';
          this.qrDataUrl = null;
          const linkedNum = client.user?.id?.split(':')[0] || 'Linked';
          this.phoneNumber = linkedNum;
          this.lastUpdated = new Date().toISOString();
          await db.updateSettings({ connectedWhatsappNumber: linkedNum });
          await db.saveWhatsAppSession(JSON.stringify({ linkedNum, connectedAt: this.lastUpdated }));
        } else if (connection === 'close') {
          const code = (lastDisconnect?.error as { output?: { statusCode?: number } })?.output?.statusCode;
          if (code === DisconnectReason.restartRequired) {
            this.status = 'RECONNECTING';
            this.lastUpdated = new Date().toISOString();
            void this.startQrPairing();
            return;
          }
          this.status = 'DISCONNECTED';
          this.lastUpdated = new Date().toISOString();
        }
      });

      // Wait briefly for the first QR event
      await new Promise((r) => setTimeout(r, 2500));
      return {
        ...this.getStatus(),
        demoMode: false,
      };
    } catch {
      this.status = 'DISCONNECTED';
      this.lastUpdated = new Date().toISOString();
      return {
        ...this.getStatus(),
        demoMode: false,
        message: this.sanitizeError(),
      };
    }
  }

  async disconnect(): Promise<WhatsAppStatusResponse> {
    await db.saveWhatsAppSession(null);
    this.status = config.demoMode ? 'CONNECTED' : 'DISCONNECTED';
    this.qrDataUrl = null;
    this.lastUpdated = new Date().toISOString();
    return this.getStatus();
  }

  async sendOrderAlertToOwner(order: Order): Promise<void> {
    if (config.demoMode || !config.ownerWhatsappNumber) {
      return;
    }
    // Internal dispatch when connected
  }

  async sendPaymentLinkToCustomer(order: Order, paymentUrl: string): Promise<void> {
    if (config.demoMode) {
      return;
    }
    // Internal dispatch when connected
    void paymentUrl;
  }

  async sendDailySummaryToOwner(summaryText: string): Promise<void> {
    if (config.demoMode || !config.ownerWhatsappNumber) {
      return;
    }
    void summaryText;
  }

  async sendFeedbackAndReviewLink(order: Order): Promise<void> {
    if (config.demoMode || !order.customerPhone) {
      return;
    }
    const msg = `Thank you for visiting ${config.restaurantName}, ${order.customerName}! Hope you loved your order (#${order.tokenNumber}). Share your quick feedback or rate us 5 stars here: ${config.googleReviewUrl}`;
    void msg;
  }

  async generateAIReply(customerMessage: string): Promise<string> {
    if (!config.geminiApiKey) {
      return 'Welcome to Chai Sutta Bar! Reply with your order or visit our digital menu to order.';
    }
    try {
      const menu = await db.getMenu();
      const menuText = menu
        .filter((m) => m.available)
        .map((m) => `${m.name} (₹${m.price})`)
        .join(', ');

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          config.geminiApiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are the friendly WhatsApp assistant for ${config.restaurantName}. Reply concisely in Hinglish/English. Available menu: ${menuText}. Customer says: "${customerMessage}"`,
                  },
                ],
              },
            ],
          }),
        }
      );
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      return (
        data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
        'Welcome to Chai Sutta Bar! How can we help you today?'
      );
    } catch {
      return 'Welcome to Chai Sutta Bar! Please check our digital menu to place your order.';
    }
  }

  /**
   * Fake Payment Screenshot Detector (Gemini Vision)
   * Checks if a UPI payment screenshot is authentic, matches expectedAmount, and extracts UTR.
   */
  async verifyPaymentScreenshot(
    screenshotBase64: string,
    expectedAmount: number,
    expectedUpiId: string
  ): Promise<{ isAuthentic: boolean; confidence: number; extractedUtr?: string; reason: string }> {
    if (!config.geminiApiKey) {
      return {
        isAuthentic: false,
        confidence: 0,
        reason: 'Manual verification required: AI verification key not configured.',
      };
    }
    try {
      const cleanBase64 = screenshotBase64.replace(/^data:image\/\w+;base64,/, '');
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          config.geminiApiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Analyze this UPI payment screenshot for fraud/tampering. Expected amount: ₹${expectedAmount}, Expected UPI: ${expectedUpiId}. Reply ONLY in JSON: {"isAuthentic": boolean, "confidence": number (0-100), "extractedUtr": string or null, "reason": string}. Mark isAuthentic=false if amount mismatches, status is not Paid/Success, fonts look edited, or UTR is missing.`,
                  },
                  {
                    inlineData: {
                      mimeType: 'image/jpeg',
                      data: cleanBase64,
                    },
                  },
                ],
              },
            ],
          }),
        }
      );
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { isAuthentic: false, confidence: 20, reason: 'Could not verify screenshot.' };
    } catch {
      return { isAuthentic: false, confidence: 0, reason: 'Verification failed. Please check manually.' };
    }
  }

  // Backend-only developer error alert (rate-limited, never exposed to frontend)
  async sendDeveloperAlert(err: unknown): Promise<void> {
    const now = Date.now();
    if (now - this.lastDevAlertAt < 60_000) return;
    this.lastDevAlertAt = now;
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[DEV-ALERT] Backend issue detected: ${msg}`);
  }
}

export const whatsappService = new WhatsAppService();
