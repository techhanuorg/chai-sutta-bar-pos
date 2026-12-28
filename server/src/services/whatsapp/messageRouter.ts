import { config } from '../../config.js';
import { generateGeminiReply } from '../../utils/geminiClient.js';
import { enqueueWhatsAppMessage } from './messageQueue.js';

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (raw.startsWith('+')) return raw;
  return `+${digits}`;
}

export async function handleIncomingWhatsAppMessage(fromJid: string, text: string): Promise<void> {
  const cleanText = text.trim();
  if (!cleanText) return;

  const phone = normalizeIndianPhone(fromJid.split('@')[0] || '');
  const systemPrompt = `You are the friendly WhatsApp assistant for ${config.cafeName} (CSB).
Reply concisely in Hinglish/English. Mention our Kulhad Chai, Hot/Cold Coffee, Maggi, Burgers, Sandwiches, Pizza & Pasta.
If they want to order, share: ${config.allowedOrigins[0] || 'https://chai-sutta-bar-demo.onrender.com'}/menu`;

  const reply = await generateGeminiReply(cleanText, systemPrompt);
  if (reply) {
    enqueueWhatsAppMessage(phone, reply);
  }
}

export function sendOrderCompletionReview(phone: string, tokenNumber: number): void {
  if (!phone) return;
  const normalized = normalizeIndianPhone(phone);
  const text = `Thank you for visiting *${config.cafeName}*! ☕\nYour order *#${tokenNumber}* is ready/completed.\n\nLoved our Kulhad Chai? Please leave us a quick review:\n${config.googleReviewUrl}`;
  enqueueWhatsAppMessage(normalized, text);
}
