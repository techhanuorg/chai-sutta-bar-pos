import { config } from '../config.js';
import { Order } from '../types.js';
import { analyzePaymentScreenshot, generateGeminiReply } from '../utils/geminiClient.js';
import {
  getWhatsAppState,
  initBaileysClient,
  logoutWhatsApp,
} from './whatsapp/baileysClient.js';
import { sendDevErrorAlert } from './whatsapp/devErrorAlert.js';
import { enqueueWhatsAppMessage } from './whatsapp/messageQueue.js';
import { sendOrderCompletionReview } from './whatsapp/messageRouter.js';

export type WhatsAppUIStatus =
  | 'Connected'
  | 'Scan QR to Connect'
  | 'Reconnecting...'
  | 'Disconnected';

export interface WhatsAppStatusResponse {
  status: WhatsAppUIStatus;
  qrDataUrl?: string;
  connectedNumber?: string;
  lastError?: string;
}

function mapStatus(): WhatsAppStatusResponse {
  const s = getWhatsAppState();
  const statusMap: Record<string, WhatsAppUIStatus> = {
    CONNECTED: 'Connected',
    QR_READY: 'Scan QR to Connect',
    RECONNECTING: 'Reconnecting...',
    DISCONNECTED: 'Disconnected',
  };
  return {
    status: statusMap[s.status] || 'Disconnected',
    qrDataUrl: s.qrCode || undefined,
    connectedNumber: s.connectedPhone || undefined,
  };
}

class WhatsAppService {
  getStatus(): WhatsAppStatusResponse {
    return mapStatus();
  }

  async initialize(): Promise<void> {
    await initBaileysClient();
  }

  async reconnect(): Promise<WhatsAppStatusResponse> {
    await initBaileysClient();
    return mapStatus();
  }

  async startQrPairing(): Promise<WhatsAppStatusResponse> {
    await initBaileysClient();
    return mapStatus();
  }

  async disconnect(): Promise<WhatsAppStatusResponse> {
    await logoutWhatsApp();
    return mapStatus();
  }

  async sendOrderAlertToOwner(order: Order): Promise<void> {
    if (!config.ownerWhatsappNumber) return;
    const text = `🔔 *New Order #${order.tokenNumber}*\nTable: ${order.tableNumber}\nCustomer: ${order.customerName}\nTotal: ₹${order.total}`;
    enqueueWhatsAppMessage(config.ownerWhatsappNumber, text);
  }

  async sendPaymentLinkToCustomer(order: Order, paymentUrl: string): Promise<void> {
    if (!order.customerPhone) return;
    const text = `Thank you for ordering at *${config.cafeName}*! ☕\nToken: *#${order.tokenNumber}*\nTotal: *₹${order.total}*\nPay via UPI: ${paymentUrl}`;
    enqueueWhatsAppMessage(order.customerPhone, text);
  }

  async sendDailySummaryToOwner(summaryText: string): Promise<void> {
    if (!config.ownerWhatsappNumber) return;
    enqueueWhatsAppMessage(config.ownerWhatsappNumber, summaryText);
  }

  async sendFeedbackAndReviewLink(order: Order): Promise<void> {
    if (!order.customerPhone) return;
    sendOrderCompletionReview(order.customerPhone, order.tokenNumber);
  }

  async verifyPaymentScreenshot(
    base64Image: string,
    expectedAmountOrMime?: number | string,
    mimeType = 'image/jpeg'
  ) {
    const resolvedMime = typeof expectedAmountOrMime === 'string' ? expectedAmountOrMime : mimeType;
    const res = await analyzePaymentScreenshot(base64Image, resolvedMime);
    return {
      ...res,
      extractedUtr: res.utrNumber,
    };
  }

  async generateAIReply(customerMessage: string): Promise<string> {
    const reply = await generateGeminiReply(
      customerMessage,
      `You are the friendly assistant for ${config.cafeName}. Reply concisely in Hinglish/English.`
    );
    return reply || `Order from our menu: https://chai-sutta-bar-demo.onrender.com/menu`;
  }

  async sendDeveloperAlert(err: unknown): Promise<void> {
    await sendDevErrorAlert('Server', err);
  }
}

export const whatsappService = new WhatsAppService();
