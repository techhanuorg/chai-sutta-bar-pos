import { config } from '../../config.js';
import { sendWhatsAppMessage } from './baileysClient.js';

let lastAlertTime = 0;
const COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

export async function sendDevErrorAlert(context: string, err: unknown): Promise<void> {
  const phone = config.devAlertPhone;
  if (!phone) return;

  const now = Date.now();
  if (now - lastAlertTime < COOLDOWN_MS) {
    return;
  }
  lastAlertTime = now;

  const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  const text = `🚨 *CSB Server Alert* (${context})\nBhai, backend mein ek error aaya hai:\n\`\`\`${msg.slice(0, 400)}\`\`\`\nTime: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`;

  try {
    await sendWhatsAppMessage(phone, text);
  } catch {
    // Ignore if WhatsApp is not connected yet
  }
}

export function registerGlobalErrorHandlers(): void {
  process.on('uncaughtException', (err) => {
    console.error('[uncaughtException]', err);
    void sendDevErrorAlert('uncaughtException', err);
  });

  process.on('unhandledRejection', (reason) => {
    console.error('[unhandledRejection]', reason);
    void sendDevErrorAlert('unhandledRejection', reason);
  });
}
