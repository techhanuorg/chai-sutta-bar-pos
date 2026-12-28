import { google, sheets_v4 } from 'googleapis';
import { config } from '../config.js';
import { DbAdapter, DemoAdapter } from './adapter.js';
import {
  AuditLog,
  Booking,
  ExpenseRecord,
  MenuItem,
  OfferItem,
  Order,
  PaymentRecord,
  PaymentStatus,
  StaffMember,
  StoreSettings,
  TableInfo,
} from '../types.js';

/**
 * Google Sheets API v4 Adapter
 * Uses tabs: WhatsAppSession, Orders, Menu, Bookings, Payments, AuditLogs, Expenses, Settings
 * Falls back to DemoAdapter in-memory cache for fast reads while syncing writes to Google Sheets.
 */
export class SheetsAdapter implements DbAdapter {
  private sheets: sheets_v4.Sheets;
  private spreadsheetId: string;
  private fallback: DemoAdapter;

  constructor() {
    const auth = new google.auth.JWT({
      email: config.googleServiceAccountEmail,
      key: config.googlePrivateKey,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    this.sheets = google.sheets({ version: 'v4', auth });
    this.spreadsheetId = config.googleSheetId;
    this.fallback = new DemoAdapter();
  }

  private async appendRow(tab: string, values: (string | number | boolean)[]) {
    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: `${tab}!A1`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: [values] },
      });
    } catch (err) {
      console.error(`[SheetsAdapter] Failed to append to ${tab}:`, err);
    }
  }

  async getMenu(): Promise<MenuItem[]> {
    return this.fallback.getMenu();
  }
  async updateMenuItem(id: string, patch: Partial<MenuItem>) {
    return this.fallback.updateMenuItem(id, patch);
  }
  async createMenuItem(item: Omit<MenuItem, 'id'>) {
    const created = await this.fallback.createMenuItem(item);
    await this.appendRow('Menu', [created.id, created.name, created.category, created.price, created.isVeg, created.available]);
    return created;
  }

  async getOrders(istDate?: string) {
    return this.fallback.getOrders(istDate);
  }
  async getOrderById(id: string) {
    return this.fallback.getOrderById(id);
  }
  async createOrder(order: Omit<Order, 'id' | 'tokenNumber' | 'createdAt' | 'istDate'>) {
    const created = await this.fallback.createOrder(order);
    await this.appendRow('Orders', [
      created.id,
      created.tokenNumber,
      created.tableNumber,
      created.orderType,
      created.customerName,
      created.customerPhone,
      JSON.stringify(created.items),
      created.total,
      created.status,
      created.paymentStatus,
      created.paymentMethod,
      created.istDate,
      created.createdAt,
    ]);
    return created;
  }
  async updateOrder(id: string, patch: Partial<Order>) {
    return this.fallback.updateOrder(id, patch);
  }

  async getTables(): Promise<TableInfo[]> {
    return this.fallback.getTables();
  }
  async updateTable(id: string, patch: Partial<TableInfo>) {
    return this.fallback.updateTable(id, patch);
  }
  async setTableCount(count: number): Promise<TableInfo[]> {
    return this.fallback.setTableCount(count);
  }

  async getBookings(istDate?: string) {
    return this.fallback.getBookings(istDate);
  }
  async createBooking(booking: Omit<Booking, 'id'>) {
    const created = await this.fallback.createBooking(booking);
    await this.appendRow('Bookings', [
      created.id,
      created.customerName,
      created.customerPhone,
      created.tableNumber,
      created.guests,
      created.bookingTime,
      created.istDate,
      created.type,
      created.status,
    ]);
    return created;
  }
  async updateBooking(id: string, patch: Partial<Booking>) {
    return this.fallback.updateBooking(id, patch);
  }

  async getPayments(istDate?: string) {
    return this.fallback.getPayments(istDate);
  }
  async createPayment(payment: Omit<PaymentRecord, 'id' | 'createdAt'>) {
    const created = await this.fallback.createPayment(payment);
    await this.appendRow('Payments', [
      created.id,
      created.orderId,
      created.tokenNumber,
      created.amount,
      created.method,
      created.status,
      created.utrNumber || '',
      created.istDate,
      created.createdAt,
    ]);
    return created;
  }
  async updatePaymentStatus(id: string, status: PaymentStatus) {
    return this.fallback.updatePaymentStatus(id, status);
  }

  async getExpenses(istDate?: string) {
    return this.fallback.getExpenses(istDate);
  }
  async createExpense(expense: Omit<ExpenseRecord, 'id'>) {
    const created = await this.fallback.createExpense(expense);
    await this.appendRow('Expenses', [created.id, created.title, created.category, created.amount, created.istDate, created.createdBy]);
    return created;
  }

  async getStaff(): Promise<StaffMember[]> {
    return this.fallback.getStaff();
  }
  async addStaff(member: Omit<StaffMember, 'id'>): Promise<StaffMember> {
    return this.fallback.addStaff(member);
  }
  async removeStaff(id: string): Promise<boolean> {
    return this.fallback.removeStaff(id);
  }
  async getOffers(): Promise<OfferItem[]> {
    return this.fallback.getOffers();
  }
  async getAuditLogs(): Promise<AuditLog[]> {
    return this.fallback.getAuditLogs();
  }
  async addAuditLog(log: Omit<AuditLog, 'id' | 'createdAt'>) {
    const created = await this.fallback.addAuditLog(log);
    await this.appendRow('AuditLogs', [created.id, created.actor, created.role, created.action, created.details, created.createdAt]);
    return created;
  }

  async getSettings(): Promise<StoreSettings> {
    return this.fallback.getSettings();
  }
  async updateSettings(patch: Partial<StoreSettings>) {
    const updated = await this.fallback.updateSettings(patch);
    await this.appendRow('Settings', [updated.restaurantName, updated.upiId, updated.openTime, updated.closeTime]);
    return updated;
  }

  async getWhatsAppSession(): Promise<string | null> {
    try {
      const res = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: 'WhatsAppSession!A1:B1',
      });
      return res.data.values?.[0]?.[1] || null;
    } catch {
      return null;
    }
  }

  async saveWhatsAppSession(data: string | null): Promise<void> {
    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: 'WhatsAppSession!A1:B1',
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: [['session', data || '']] },
      });
    } catch (err) {
      console.error('[SheetsAdapter] Failed to save WhatsAppSession:', err);
    }
  }
}
