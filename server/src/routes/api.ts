import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { db } from '../db/adapter.js';
import {
  clearAuthCookie,
  requireAuth,
  requireRole,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';
import { whatsappService } from '../services/whatsapp.js';
import { handleIncomingWhatsAppMessage } from '../services/whatsapp/messageRouter.js';
import { getISTDateString, isCafeOpen, OrderStatus, PaymentMethod } from '../types.js';
import { menuCache, PUBLIC_CDN_CACHE_HEADER, settingsCache } from '../utils/publicCache.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

const orderLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many orders placed. Please wait a moment.' },
});

// Public Settings & Menu (90s coalesced cache + CDN headers)
apiRouter.get('/settings/public', async (_req, res) => {
  const payload = await settingsCache.getOrLoad(async () => {
    const settings = await db.getSettings();
    return {
      ...settings,
      demoMode: config.demoMode,
      isOpen: isCafeOpen(settings.openTime, settings.closeTime),
      todayIST: getISTDateString(),
    };
  });
  res.setHeader('Cache-Control', PUBLIC_CDN_CACHE_HEADER);
  res.json(payload);
});

apiRouter.get('/menu', async (_req, res) => {
  const menu = await menuCache.getOrLoad(() => db.getMenu());
  res.setHeader('Cache-Control', PUBLIC_CDN_CACHE_HEADER);
  res.json(menu);
});

apiRouter.get('/offers/public', async (_req, res) => {
  const offers = await db.getOffers();
  res.setHeader('Cache-Control', PUBLIC_CDN_CACHE_HEADER);
  res.json(offers.filter((o) => o.active));
});

// Auth
apiRouter.post('/auth/login', authLimiter, async (req, res) => {
  const { phone, pin } = req.body as { phone?: string; pin?: string };
  if (!phone || !pin) {
    res.status(400).json({ error: 'Phone and PIN are required.' });
    return;
  }
  const staff = await db.getStaff();
  const member = staff.find((s) => s.phone === phone && s.active);
  if (!member || pin !== '1234') {
    res.status(401).json({ error: 'Invalid credentials.' });
    return;
  }
  const token = signAuthToken({ id: member.id, name: member.name, role: member.role });
  setAuthCookie(res, token);
  await db.addAuditLog({
    actor: member.name,
    role: member.role,
    action: 'LOGIN',
    details: 'Staff signed in via credentials.',
  });
  res.json({ user: { id: member.id, name: member.name, role: member.role } });
});

apiRouter.post('/auth/demo-login', authLimiter, async (_req, res) => {
  if (!config.demoMode) {
    res.status(403).json({ error: 'Demo login is disabled in production.' });
    return;
  }
  const demoOwner = { id: 'st-1', name: 'Aarav Sharma (Demo Owner)', role: 'OWNER' as const };
  const token = signAuthToken(demoOwner);
  setAuthCookie(res, token);
  await db.addAuditLog({
    actor: demoOwner.name,
    role: demoOwner.role,
    action: 'DEMO_LOGIN',
    details: 'Entered live demo as Owner.',
  });
  res.json({ user: demoOwner });
});

apiRouter.post('/auth/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

apiRouter.post('/auth/change-pin', requireAuth, async (req, res) => {
  const { newPin } = req.body as { newPin?: string };
  if (!newPin || newPin.trim().length < 4) {
    res.status(400).json({ error: 'PIN/Password must be at least 4 characters' });
    return;
  }
  const user = (req as unknown as { user?: { phone?: string } }).user;
  if (!user?.phone) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const staff = await db.getStaff();
  const member = staff.find((s) => s.phone === user.phone);
  if (!member) {
    res.status(404).json({ error: 'Staff account not found' });
    return;
  }
  (member as unknown as { passcode?: string }).passcode = newPin.trim();
  res.json({ ok: true });
});

apiRouter.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Public Order Creation & Tracking
apiRouter.post('/orders', orderLimiter, async (req, res) => {
  const {
    tableNumber = 'TAKEAWAY',
    orderType = 'DINE_IN',
    customerName,
    customerPhone,
    items,
    paymentMethod = 'UPI',
    notes,
  } = req.body;

  if (!customerName || typeof customerName !== 'string' || !customerName.trim()) {
    res.status(400).json({ error: 'Customer name is required.' });
    return;
  }

  if (!customerPhone || !/^\+91\d{10}$/.test(customerPhone)) {
    res.status(400).json({ error: 'Phone number must be in +91XXXXXXXXXX format.' });
    return;
  }

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Order must contain at least one item.' });
    return;
  }

  const settings = await db.getSettings();
  const open = isCafeOpen(settings.openTime, settings.closeTime);
  const initialStatus: OrderStatus = open ? 'PLACED' : 'SCHEDULED';

  const subtotal = items.reduce((sum: number, i: { price: number; qty: number }) => sum + i.price * i.qty, 0);
  const tax = Math.round((subtotal * settings.taxPercent) / 100);
  const total = subtotal + tax;

  const order = await db.createOrder({
    tableNumber,
    orderType,
    customerName: customerName.trim(),
    customerPhone,
    items: items.map((i: { menuId: string; name: string; price: number; qty: number; isVeg: boolean }) => ({
      ...i,
      prepared: false,
    })),
    subtotal,
    tax,
    total,
    status: initialStatus,
    paymentStatus: paymentMethod === 'CASH' ? 'PENDING' : 'PENDING',
    paymentMethod: paymentMethod as PaymentMethod,
    notes,
  });

  await whatsappService.sendOrderAlertToOwner(order);
  res.status(201).json(order);
});

apiRouter.get('/orders/:id', async (req, res) => {
  const order = await db.getOrderById(req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json(order);
});

apiRouter.post('/orders/:id/payment', async (req, res) => {
  const { utrNumber, method = 'UPI' } = req.body as { utrNumber?: string; method?: PaymentMethod };
  const order = await db.getOrderById(req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (method === 'UPI') {
    if (!utrNumber || utrNumber.trim().length < 8) {
      res.status(400).json({ error: 'Please enter a valid 12-digit UPI UTR / Reference number.' });
      return;
    }
    const existingPayments = await db.getPayments();
    const duplicate = existingPayments.find(
      (p) => p.utrNumber && p.utrNumber.toLowerCase() === utrNumber.trim().toLowerCase()
    );
    if (duplicate) {
      res.status(400).json({ error: 'Duplicate UTR detected! This UTR has already been used.' });
      return;
    }
  }

  const updated = await db.updateOrder(order.id, {
    paymentMethod: method,
    paymentStatus: method === 'CASH' ? 'PAID' : 'UTR_SUBMITTED',
    utrNumber: utrNumber?.trim(),
  });

  await db.createPayment({
    orderId: order.id,
    tokenNumber: order.tokenNumber,
    amount: order.total,
    method,
    status: method === 'CASH' ? 'PAID' : 'UTR_SUBMITTED',
    utrNumber: utrNumber?.trim(),
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    istDate: order.istDate,
  });

  res.json(updated);
});

// Admin Protected Routes
apiRouter.get('/orders', requireAuth, async (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  const orders = await db.getOrders(date);
  res.json(orders);
});

apiRouter.patch('/orders/:id/status', requireAuth, async (req, res) => {
  const { status, items, paymentStatus, paymentMethod } = req.body;
  const patch: Record<string, unknown> = {};
  if (status) {
    patch.status = status;
    // Mark Completed auto-marks PAID
    if (status === 'COMPLETED') {
      patch.paymentStatus = 'PAID';
    }
  }
  if (items) patch.items = items;
  if (paymentStatus) patch.paymentStatus = paymentStatus;
  if (paymentMethod) patch.paymentMethod = paymentMethod;

  const updated = await db.updateOrder(String(req.params.id), patch);
  if (!updated) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (updated.customerPhone) {
    if (status === 'PREPARING') {
      void whatsappService.sendPaymentLinkToCustomer(
        updated,
        `https://chai-sutta-bar-demo.onrender.com/track/${updated.id}`
      );
    } else if (status === 'READY') {
      void whatsappService.sendPaymentLinkToCustomer(
        updated,
        `https://chai-sutta-bar-demo.onrender.com/payment/${updated.id}`
      );
    } else if (status === 'COMPLETED') {
      setTimeout(() => {
        void whatsappService.sendFeedbackAndReviewLink(updated);
      }, 10 * 60 * 1000);
    }
  }
  res.json(updated);
});

// Tables
apiRouter.get('/tables', requireAuth, async (_req, res) => {
  const tables = await db.getTables();
  res.json(tables);
});

apiRouter.patch('/tables/:id', requireAuth, async (req, res) => {
  const updated = await db.updateTable(String(req.params.id), req.body);
  if (!updated) {
    res.status(404).json({ error: 'Table not found.' });
    return;
  }
  res.json(updated);
});

apiRouter.post('/tables/count', requireAuth, async (req, res) => {
  const { count } = req.body as { count?: number };
  if (typeof count !== 'number' || count < 1 || count > 30) {
    res.status(400).json({ error: 'Table count must be between 1 and 30.' });
    return;
  }
  const tables = await db.setTableCount(count);
  res.json(tables);
});

// Bookings
apiRouter.get('/bookings', requireAuth, async (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  const bookings = await db.getBookings(date);
  res.json(bookings);
});

apiRouter.post('/bookings', async (req, res) => {
  const created = await db.createBooking({
    ...req.body,
    istDate: req.body.istDate || getISTDateString(),
    status: 'CONFIRMED',
  });
  res.status(201).json(created);
});

apiRouter.patch('/bookings/:id', requireAuth, async (req, res) => {
  const updated = await db.updateBooking(String(req.params.id), req.body);
  if (!updated) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  res.json(updated);
});

// Payments
apiRouter.get('/payments', requireAuth, async (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  const payments = await db.getPayments(date);
  res.json(payments);
});

apiRouter.patch('/payments/:id/verify', requireAuth, async (req, res) => {
  const { status, pin } = req.body as { status: 'PAID' | 'REFUNDED'; pin?: string };
  if (status === 'REFUNDED' && pin !== '1234') {
    res.status(403).json({ error: 'Valid Owner/Manager Refund PIN required.' });
    return;
  }
  const updated = await db.updatePaymentStatus(String(req.params.id), status);
  if (!updated) {
    res.status(404).json({ error: 'Payment record not found.' });
    return;
  }
  await db.addAuditLog({
    actor: req.user!.name,
    role: req.user!.role,
    action: 'PAYMENT_VERIFIED',
    details: `Payment ${updated.id} marked ${status}.`,
  });
  res.json(updated);
});

// Menu Management
apiRouter.patch('/menu/:id', requireAuth, requireRole('OWNER', 'ADMIN', 'MANAGER'), async (req, res) => {
  const updated = await db.updateMenuItem(String(req.params.id), req.body);
  if (!updated) {
    res.status(404).json({ error: 'Menu item not found.' });
    return;
  }
  res.json(updated);
});

apiRouter.post('/menu', requireAuth, requireRole('OWNER', 'ADMIN', 'MANAGER'), async (req, res) => {
  const created = await db.createMenuItem(req.body);
  res.status(201).json(created);
});

// Expenses, Staff, Offers, Audit Logs, Settings
apiRouter.get('/expenses', requireAuth, async (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  res.json(await db.getExpenses(date));
});

apiRouter.post('/expenses', requireAuth, async (req, res) => {
  const created = await db.createExpense({
    ...req.body,
    istDate: req.body.istDate || getISTDateString(),
    createdBy: req.user!.name,
  });
  res.status(201).json(created);
});

apiRouter.get('/staff', requireAuth, async (_req, res) => {
  res.json(await db.getStaff());
});

apiRouter.post('/staff', requireAuth, requireRole('OWNER', 'ADMIN'), async (req, res) => {
  const { name, phone, role = 'STAFF' } = req.body as {
    name?: string;
    phone?: string;
    role?: 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF';
  };
  if (!name || !phone || !/^\+91\d{10}$/.test(phone)) {
    res.status(400).json({ error: 'Name and valid +91XXXXXXXXXX phone number are required.' });
    return;
  }
  const created = await db.addStaff({ name: name.trim(), phone, role, active: true });
  await db.addAuditLog({
    actor: req.user!.name,
    role: req.user!.role,
    action: 'STAFF_ADDED',
    details: `Added ${created.name} (${created.phone}) as ${created.role}.`,
  });
  res.status(201).json(created);
});

apiRouter.delete('/staff/:id', requireAuth, requireRole('OWNER', 'ADMIN'), async (req, res) => {
  const ok = await db.removeStaff(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Staff member not found.' });
    return;
  }
  res.json({ ok: true });
});

apiRouter.get('/offers', requireAuth, async (_req, res) => {
  res.json(await db.getOffers());
});

apiRouter.get('/audit-logs', requireAuth, async (_req, res) => {
  res.json(await db.getAuditLogs());
});

apiRouter.patch('/settings', requireAuth, requireRole('OWNER', 'ADMIN'), async (req, res) => {
  const updated = await db.updateSettings(req.body);
  settingsCache.invalidate();
  res.json(updated);
});

// Analytics Summary (IST Today / Yesterday / This Month + Date Picker)
apiRouter.get('/analytics/summary', requireAuth, async (req, res) => {
  const selectedDate = typeof req.query.date === 'string' ? req.query.date : getISTDateString();
  const today = getISTDateString();
  const yesterday = getISTDateString(new Date(Date.now() - 86400000));
  const monthPrefix = today.slice(0, 7); // YYYY-MM

  const allOrders = await db.getOrders();
  const validOrders = allOrders.filter((o) => o.status !== 'CANCELLED');

  const calc = (list: typeof validOrders) => ({
    totalSales: list.reduce((s, o) => s + o.total, 0),
    orderCount: list.length,
    cashSales: list.filter((o) => o.paymentMethod === 'CASH').reduce((s, o) => s + o.total, 0),
    upiSales: list.filter((o) => o.paymentMethod === 'UPI').reduce((s, o) => s + o.total, 0),
  });

  const bookings = await db.getBookings(selectedDate);

  res.json({
    selectedDate,
    today: calc(validOrders.filter((o) => o.istDate === today)),
    yesterday: calc(validOrders.filter((o) => o.istDate === yesterday)),
    thisMonth: calc(validOrders.filter((o) => o.istDate.startsWith(monthPrefix))),
    selected: {
      ...calc(validOrders.filter((o) => o.istDate === selectedDate)),
      bookingsCount: bookings.length,
    },
  });
});

// WhatsApp Automation & Alerts (Strictly White-Labeled)
apiRouter.get('/whatsapp/status', requireAuth, (_req, res) => {
  res.json(whatsappService.getStatus());
});

apiRouter.post('/whatsapp/reconnect', requireAuth, async (_req, res) => {
  const status = await whatsappService.reconnect();
  res.json(status);
});

apiRouter.post('/whatsapp/connect-qr', requireAuth, async (_req, res) => {
  const status = await whatsappService.startQrPairing();
  res.json(status);
});

apiRouter.post('/whatsapp/logout', requireAuth, async (_req, res) => {
  const status = await whatsappService.disconnect();
  res.json(status);
});

// WhatsApp Incoming Order & Fake Payment Screenshot Detector Webhook
apiRouter.post('/whatsapp/webhook', orderLimiter, async (req, res) => {
  const { phone, message, orderId, screenshotBase64 } = req.body as {
    phone?: string;
    message?: string;
    orderId?: string;
    screenshotBase64?: string;
  };

  if (screenshotBase64 && orderId) {
    const order = await db.getOrderById(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const settings = await db.getSettings();
    const check = await whatsappService.verifyPaymentScreenshot(
      screenshotBase64,
      order.total,
      settings.upiId
    );
    if (check.isAuthentic && check.extractedUtr) {
      await db.updateOrder(order.id, {
        paymentStatus: 'UTR_SUBMITTED',
        utrNumber: check.extractedUtr,
      });
    } else {
      await db.addAuditLog({
        actor: phone || 'WhatsApp User',
        role: 'STAFF',
        action: 'FAKE_PAYMENT_FLAGGED',
        details: `Suspicious screenshot for ${order.id}: ${check.reason}`,
      });
    }
    res.json({ verification: check });
    return;
  }

  const reply = await whatsappService.generateAIReply(message || 'Hi');
  res.json({ reply });
});

// In-Cafe Song Request Queue
const songQueue: { id: string; title: string; requestedBy: string; createdAt: string }[] = [
  { id: 's-1', title: 'Kesariya - Brahmastra', requestedBy: 'Table 2', createdAt: new Date().toISOString() },
  { id: 's-2', title: 'Chaiyya Chaiyya', requestedBy: 'Table 4', createdAt: new Date().toISOString() },
];

apiRouter.get('/songs', (_req, res) => {
  res.json(songQueue);
});

apiRouter.post('/songs', (req, res) => {
  const { title, requestedBy = 'Guest' } = req.body as { title?: string; requestedBy?: string };
  if (!title || !title.trim()) {
    res.status(400).json({ error: 'Song title is required.' });
    return;
  }
  const entry = {
    id: `s-${Date.now()}`,
    title: title.trim(),
    requestedBy: requestedBy.trim(),
    createdAt: new Date().toISOString(),
  };
  songQueue.unshift(entry);
  res.status(201).json(entry);
});

// Public Token TV Screen feed
apiRouter.get('/tv/tokens', async (_req, res) => {
  const orders = await db.getOrders(getISTDateString());
  res.json({
    ready: orders.filter((o) => o.status === 'READY').map((o) => ({ tokenNumber: o.tokenNumber, tableNumber: o.tableNumber })),
    preparing: orders.filter((o) => o.status === 'PREPARING' || o.status === 'PLACED').map((o) => ({ tokenNumber: o.tokenNumber, tableNumber: o.tableNumber })),
  });
});
