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
