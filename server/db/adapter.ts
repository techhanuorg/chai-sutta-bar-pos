import {
  AuditLog,
  Booking,
  ExpenseRecord,
  getISTDateString,
  MenuItem,
  OfferItem,
  Order,
  OrderStatus,
  PaymentRecord,
  PaymentStatus,
  StaffMember,
  StoreSettings,
  TableInfo,
} from '../types.js';
import { config } from '../config.js';

export interface DbAdapter {
  getMenu(): Promise<MenuItem[]>;
  updateMenuItem(id: string, patch: Partial<MenuItem>): Promise<MenuItem | null>;
  createMenuItem(item: Omit<MenuItem, 'id'>): Promise<MenuItem>;

  getOrders(istDate?: string): Promise<Order[]>;
  getOrderById(id: string): Promise<Order | null>;
  createOrder(order: Omit<Order, 'id' | 'tokenNumber' | 'createdAt' | 'istDate'>): Promise<Order>;
  updateOrder(id: string, patch: Partial<Order>): Promise<Order | null>;

  getTables(): Promise<TableInfo[]>;
  updateTable(id: string, patch: Partial<TableInfo>): Promise<TableInfo | null>;
  setTableCount(count: number): Promise<TableInfo[]>;

  getBookings(istDate?: string): Promise<Booking[]>;
  createBooking(booking: Omit<Booking, 'id'>): Promise<Booking>;
  updateBooking(id: string, patch: Partial<Booking>): Promise<Booking | null>;

  getPayments(istDate?: string): Promise<PaymentRecord[]>;
  createPayment(payment: Omit<PaymentRecord, 'id' | 'createdAt'>): Promise<PaymentRecord>;
  updatePaymentStatus(id: string, status: PaymentStatus): Promise<PaymentRecord | null>;

  getExpenses(istDate?: string): Promise<ExpenseRecord[]>;
  createExpense(expense: Omit<ExpenseRecord, 'id'>): Promise<ExpenseRecord>;

  getStaff(): Promise<StaffMember[]>;
  getOffers(): Promise<OfferItem[]>;
  getAuditLogs(): Promise<AuditLog[]>;
  addAuditLog(log: Omit<AuditLog, 'id' | 'createdAt'>): Promise<AuditLog>;

  getSettings(): Promise<StoreSettings>;
  updateSettings(patch: Partial<StoreSettings>): Promise<StoreSettings>;

  getWhatsAppSession(): Promise<string | null>;
  saveWhatsAppSession(data: string | null): Promise<void>;
}

const DEMO_MENU: MenuItem[] = [
  // Kulhad Chai
  {
    id: 'm-chai-1',
    name: 'Chocolate Chai',
    category: 'Kulhad Chai',
    price: 20,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=400&q=80',
    description: 'Signature CSB kulhad chai infused with rich cocoa.',
  },
  {
    id: 'm-chai-2',
    name: 'Adrak Chai',
    category: 'Kulhad Chai',
    price: 15,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=400&q=80',
    description: 'Freshly crushed ginger brewed with Assam tea in a clay kulhad.',
  },
  {
    id: 'm-chai-3',
    name: 'Rose Chai',
    category: 'Kulhad Chai',
    price: 20,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=400&q=80',
    description: 'Aromatic rose-infused kulhad chai with a floral finish.',
  },
  {
    id: 'm-chai-4',
    name: 'Paan Chai',
    category: 'Kulhad Chai',
    price: 20,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?auto=format&fit=crop&w=400&q=80',
    description: 'Refreshing betel leaf twist on classic kulhad chai.',
  },
  {
    id: 'm-chai-5',
    name: 'Elaichi Chai',
    category: 'Kulhad Chai',
    price: 15,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=400&q=80',
    description: 'Fragrant green cardamom brewed slowly in creamy milk.',
  },
  {
    id: 'm-chai-6',
    name: 'Masala Chai',
    category: 'Kulhad Chai',
    price: 20,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1563822249366-3efb23b8e0c9?auto=format&fit=crop&w=400&q=80',
    description: 'Traditional Indian spices blended with strong kadak chai.',
  },
  {
    id: 'm-chai-7',
    name: 'Kesariya Chai',
    category: 'Kulhad Chai',
    price: 25,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=400&q=80',
    description: 'Royal saffron strands simmered in velvety kulhad chai.',
  },
  {
    id: 'm-chai-8',
    name: 'Lemon Iced Tea',
    category: 'Kulhad Chai',
    price: 40,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=400&q=80',
    description: 'Chilled zesty lemon iced tea served over ice.',
  },
  // Hot Coffee & Shakes
  {
    id: 'm-cof-1',
    name: 'CSB Special Coffee',
    category: 'Hot Coffee & Shakes',
    price: 35,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=80',
    description: 'Frothy hot coffee crafted with CSB house roast.',
  },
  {
    id: 'm-cof-2',
    name: 'Cold Coffee',
    category: 'Hot Coffee & Shakes',
    price: 60,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=400&q=80',
    description: 'Thick blended cold coffee topped with cocoa dust.',
  },
  {
    id: 'm-cof-3',
    name: 'KitKat Shake',
    category: 'Hot Coffee & Shakes',
    price: 90,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=400&q=80',
    description: 'Crunchy KitKat blended into creamy chocolate milkshake.',
  },
  {
    id: 'm-cof-4',
    name: 'Oreo Shake',
    category: 'Hot Coffee & Shakes',
    price: 90,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=400&q=80',
    description: 'Classic cookies & cream shake loaded with Oreo crumble.',
  },
  {
    id: 'm-cof-5',
    name: 'Hazelnut Cold Coffee',
    category: 'Hot Coffee & Shakes',
    price: 80,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=400&q=80',
    description: 'Roasted hazelnut syrup swirled into chilled espresso.',
  },
  // Bites & Fast Food
  {
    id: 'm-bite-1',
    name: 'Bun Maska',
    category: 'Bites & Fast Food',
    price: 30,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80',
    description: 'Soft toasted bun generously layered with salted butter.',
  },
  {
    id: 'm-bite-2',
    name: 'Maggi Plain',
    category: 'Bites & Fast Food',
    price: 40,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=400&q=80',
    description: 'Steaming hot classic masala Maggi noodles.',
  },
  {
    id: 'm-bite-3',
    name: 'Cheese Maggi',
    category: 'Bites & Fast Food',
    price: 60,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=80',
    description: 'Hot masala Maggi loaded with melted cheddar & mozzarella.',
  },
  {
    id: 'm-bite-4',
    name: 'Tandoori Paneer Sandwich',
    category: 'Bites & Fast Food',
    price: 85,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=400&q=80',
    description: 'Grilled sandwich stuffed with smoky tandoori paneer.',
  },
  {
    id: 'm-bite-5',
    name: 'Peri Peri Fries',
    category: 'Bites & Fast Food',
    price: 70,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=400&q=80',
    description: 'Crispy golden fries tossed in fiery peri peri spice.',
  },
  {
    id: 'm-bite-6',
    name: 'Veg Burger',
    category: 'Bites & Fast Food',
    price: 65,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=400&q=80',
    description: 'Crispy herb patty with lettuce, tomato, and house mayo.',
  },
  {
    id: 'm-bite-7',
    name: 'Cheese Garlic Bread',
    category: 'Bites & Fast Food',
    price: 75,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=400&q=80',
    description: 'Toasted baguette slices topped with garlic butter & cheese.',
  },
  // Combos
  {
    id: 'm-combo-1',
    name: 'Chai + Bun Maska Combo',
    category: 'Combos',
    price: 40,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=400&q=80',
    description: '1 Kulhad Adrak/Masala Chai paired with warm Bun Maska.',
  },
  {
    id: 'm-combo-2',
    name: 'Cold Coffee + Fries Combo',
    category: 'Combos',
    price: 119,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=400&q=80',
    description: 'Chilled Cold Coffee served with crispy Peri Peri Fries.',
  },
  {
    id: 'm-combo-3',
    name: 'Squad Kulhad Pack',
    category: 'Combos',
    price: 149,
    isVeg: true,
    available: true,
    image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=80',
    description: '4 Kulhad Chai + 2 Cheese Maggi — built for the whole squad.',
  },
];

export class DemoAdapter implements DbAdapter {
  private menu: MenuItem[] = [...DEMO_MENU];
  private orders: Order[] = [];
  private tables: TableInfo[] = [];
  private bookings: Booking[] = [];
  private payments: PaymentRecord[] = [];
  private expenses: ExpenseRecord[] = [];
  private staff: StaffMember[] = [
    { id: 'st-1', name: 'Aarav Sharma', phone: '+919876543210', role: 'OWNER', active: true },
    { id: 'st-2', name: 'Priya Verma', phone: '+919822334455', role: 'MANAGER', active: true },
    { id: 'st-3', name: 'Rohan Das', phone: '+919811223344', role: 'STAFF', active: true },
  ];
  private offers: OfferItem[] = [
    { id: 'of-1', code: 'CSB10', title: '10% Off on Squad Packs', discountPercent: 10, active: true },
    { id: 'of-2', code: 'CHAI20', title: 'Flat 20% Off Morning Chai', discountPercent: 20, active: true },
  ];
  private auditLogs: AuditLog[] = [];
  private settings: StoreSettings = {
    restaurantName: config.restaurantName,
    upiId: config.upiId,
    upiName: config.upiName,
    openTime: config.openTime,
    closeTime: config.closeTime,
    timezone: config.timezone,
    taxPercent: 0,
    soundAlertsEnabled: true,
  };
  private whatsappSession: string | null = null;
  private tokenCounter = 104;

  constructor() {
    this.seedInitialData();
  }

  private seedInitialData() {
    const today = getISTDateString();
    const yesterdayDate = new Date(Date.now() - 86400000);
    const yesterday = getISTDateString(yesterdayDate);

    this.orders = [
      {
        id: 'ORD-101',
        tokenNumber: 101,
        tableNumber: 'T1',
        orderType: 'DINE_IN',
        customerName: 'Kabir Mehta',
        customerPhone: '+919810102020',
        items: [
          { menuId: 'm-chai-1', name: 'Chocolate Chai', price: 20, qty: 2, isVeg: true, prepared: true },
          { menuId: 'm-bite-3', name: 'Cheese Maggi', price: 60, qty: 1, isVeg: true, prepared: false },
        ],
        subtotal: 100,
        tax: 0,
        total: 100,
        status: 'PREPARING',
        paymentStatus: 'UTR_SUBMITTED',
        paymentMethod: 'UPI',
        utrNumber: '431928374651',
        createdAt: new Date(Date.now() - 18 * 60000).toISOString(),
        istDate: today,
      },
      {
        id: 'ORD-102',
        tokenNumber: 102,
        tableNumber: 'T3',
        orderType: 'DINE_IN',
        customerName: 'Ananya Singh',
        customerPhone: '+919820304050',
        items: [
          { menuId: 'm-cof-3', name: 'KitKat Shake', price: 90, qty: 1, isVeg: true, prepared: false },
          { menuId: 'm-bite-5', name: 'Peri Peri Fries', price: 70, qty: 1, isVeg: true, prepared: false },
        ],
        subtotal: 160,
        tax: 0,
        total: 160,
        status: 'PLACED',
        paymentStatus: 'PENDING',
        paymentMethod: 'UPI',
        createdAt: new Date(Date.now() - 6 * 60000).toISOString(),
        istDate: today,
      },
      {
        id: 'ORD-103',
        tokenNumber: 103,
        tableNumber: 'T4',
        orderType: 'DINE_IN',
        customerName: 'Vikram Patel',
        customerPhone: '+919830405060',
        items: [
          { menuId: 'm-combo-3', name: 'Squad Kulhad Pack', price: 149, qty: 1, isVeg: true, prepared: true },
        ],
        subtotal: 149,
        tax: 0,
        total: 149,
        status: 'READY',
        paymentStatus: 'PAID',
        paymentMethod: 'CASH',
        createdAt: new Date(Date.now() - 32 * 60000).toISOString(),
        istDate: today,
      },
      {
        id: 'ORD-104',
        tokenNumber: 104,
        tableNumber: 'TAKEAWAY',
        orderType: 'TAKEAWAY',
        customerName: 'Neha Kapoor',
        customerPhone: '+919840506070',
        items: [
          { menuId: 'm-combo-1', name: 'Chai + Bun Maska Combo', price: 40, qty: 2, isVeg: true, prepared: true },
        ],
        subtotal: 80,
        tax: 0,
        total: 80,
        status: 'COMPLETED',
        paymentStatus: 'PAID',
        paymentMethod: 'UPI',
        utrNumber: '431928300112',
        createdAt: new Date(Date.now() - 95 * 60000).toISOString(),
        istDate: today,
      },
      // Yesterday's sample orders
      {
        id: 'ORD-098',
        tokenNumber: 101,
        tableNumber: 'T2',
        orderType: 'DINE_IN',
        customerName: 'Siddharth Rao',
        customerPhone: '+919850607080',
        items: [
          { menuId: 'm-cof-2', name: 'Cold Coffee', price: 60, qty: 2, isVeg: true, prepared: true },
          { menuId: 'm-bite-4', name: 'Tandoori Paneer Sandwich', price: 85, qty: 1, isVeg: true, prepared: true },
        ],
        subtotal: 205,
        tax: 0,
        total: 205,
        status: 'COMPLETED',
        paymentStatus: 'PAID',
        paymentMethod: 'UPI',
        utrNumber: '431811223344',
        createdAt: yesterdayDate.toISOString(),
        istDate: yesterday,
      },
      {
        id: 'ORD-099',
        tokenNumber: 102,
        tableNumber: 'T5',
        orderType: 'DINE_IN',
        customerName: 'Meera Joshi',
        customerPhone: '+919860708090',
        items: [
          { menuId: 'm-chai-6', name: 'Masala Chai', price: 20, qty: 4, isVeg: true, prepared: true },
          { menuId: 'm-bite-1', name: 'Bun Maska', price: 30, qty: 2, isVeg: true, prepared: true },
        ],
        subtotal: 140,
        tax: 0,
        total: 140,
        status: 'COMPLETED',
        paymentStatus: 'PAID',
        paymentMethod: 'CASH',
        createdAt: yesterdayDate.toISOString(),
        istDate: yesterday,
      },
    ];

    this.tables = [
      { id: 'T1', label: 'Table 1', state: 'ACTIVE', activeOrderId: 'ORD-101' },
      {
        id: 'T2',
        label: 'Table 2',
        state: 'HOLD',
        heldCustomerName: 'Rahul (Hold)',
        heldCustomerPhone: '+919899887766',
        heldItems: [
          { menuId: 'm-chai-2', name: 'Adrak Chai', price: 15, qty: 3, isVeg: true },
          { menuId: 'm-bite-1', name: 'Bun Maska', price: 30, qty: 1, isVeg: true },
        ],
      },
      { id: 'T3', label: 'Table 3', state: 'ACTIVE', activeOrderId: 'ORD-102' },
      { id: 'T4', label: 'Table 4', state: 'COMPLETED', activeOrderId: 'ORD-103' },
      { id: 'T5', label: 'Table 5', state: 'AVAILABLE' },
      { id: 'T6', label: 'Table 6', state: 'AVAILABLE' },
    ];

    this.bookings = [
      {
        id: 'BK-201',
        customerName: 'Devansh Malhotra',
        customerPhone: '+919877665544',
        tableNumber: 'T5',
        guests: 4,
        bookingTime: '18:30',
        istDate: today,
        type: 'TABLE',
        status: 'CONFIRMED',
        notes: 'Window seat preferred',
      },
      {
        id: 'BK-202',
        customerName: 'Sanya Gupta',
        customerPhone: '+919866554433',
        tableNumber: 'TAKEAWAY',
        guests: 1,
        bookingTime: '19:15',
        istDate: today,
        type: 'TAKEAWAY_PREORDER',
        status: 'CONFIRMED',
        notes: '2x Chocolate Chai + 1x Cheese Garlic Bread',
      },
    ];

    this.payments = [
      {
        id: 'PAY-101',
        orderId: 'ORD-101',
        tokenNumber: 101,
        amount: 100,
        method: 'UPI',
        status: 'UTR_SUBMITTED',
        utrNumber: '431928374651',
        customerName: 'Kabir Mehta',
        customerPhone: '+919810102020',
        istDate: today,
        createdAt: new Date(Date.now() - 16 * 60000).toISOString(),
      },
      {
        id: 'PAY-103',
        orderId: 'ORD-103',
        tokenNumber: 103,
        amount: 149,
        method: 'CASH',
        status: 'PAID',
        customerName: 'Vikram Patel',
        customerPhone: '+919830405060',
        istDate: today,
        createdAt: new Date(Date.now() - 30 * 60000).toISOString(),
      },
      {
        id: 'PAY-104',
        orderId: 'ORD-104',
        tokenNumber: 104,
        amount: 80,
        method: 'UPI',
        status: 'PAID',
        utrNumber: '431928300112',
        customerName: 'Neha Kapoor',
        customerPhone: '+919840506070',
        istDate: today,
        createdAt: new Date(Date.now() - 90 * 60000).toISOString(),
      },
    ];

    this.expenses = [
      { id: 'EXP-1', title: 'Kulhad Cups (500 pcs)', category: 'Packaging', amount: 450, istDate: today, createdBy: 'Aarav Sharma' },
      { id: 'EXP-2', title: 'Fresh Milk & Ginger', category: 'Ingredients', amount: 620, istDate: today, createdBy: 'Priya Verma' },
    ];

    this.auditLogs = [
      {
        id: 'AUD-1',
        actor: 'Aarav Sharma',
        role: 'OWNER',
        action: 'DEMO_INITIALIZED',
        details: 'Loaded Chai Sutta Bar live demo seed data.',
        createdAt: new Date().toISOString(),
      },
    ];
  }

  async getMenu() {
    return this.menu;
  }

  async updateMenuItem(id: string, patch: Partial<MenuItem>) {
    const idx = this.menu.findIndex((m) => m.id === id);
    if (idx === -1) return null;
    this.menu[idx] = { ...this.menu[idx], ...patch };
    return this.menu[idx];
  }

  async createMenuItem(item: Omit<MenuItem, 'id'>) {
    const created: MenuItem = { ...item, id: `m-${Date.now()}` };
    this.menu.push(created);
    return created;
  }

  async getOrders(istDate?: string) {
    if (!istDate) return [...this.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return this.orders
      .filter((o) => o.istDate === istDate)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getOrderById(id: string) {
    return this.orders.find((o) => o.id === id) || null;
  }

  async createOrder(order: Omit<Order, 'id' | 'tokenNumber' | 'createdAt' | 'istDate'>) {
    this.tokenCounter += 1;
    const istDate = getISTDateString();
    const created: Order = {
      ...order,
      id: `ORD-${this.tokenCounter}`,
      tokenNumber: this.tokenCounter,
      createdAt: new Date().toISOString(),
      istDate,
    };
    this.orders.unshift(created);

    // Update table state if dine-in
    if (created.tableNumber.startsWith('T')) {
      const tbl = this.tables.find((t) => t.id === created.tableNumber);
      if (tbl) {
        tbl.state = 'ACTIVE';
        tbl.activeOrderId = created.id;
      }
    }

    // Create payment record if UTR already provided or paid
    if (created.paymentStatus !== 'PENDING') {
      await this.createPayment({
        orderId: created.id,
        tokenNumber: created.tokenNumber,
        amount: created.total,
        method: created.paymentMethod,
        status: created.paymentStatus,
        utrNumber: created.utrNumber,
        customerName: created.customerName,
        customerPhone: created.customerPhone,
        istDate,
      });
    }

    return created;
  }

  async updateOrder(id: string, patch: Partial<Order>) {
    const idx = this.orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    const updated = { ...this.orders[idx], ...patch };
    this.orders[idx] = updated;

    // Auto-mark table completed if order completed
    if (updated.status === 'COMPLETED' && updated.tableNumber.startsWith('T')) {
      const tbl = this.tables.find((t) => t.id === updated.tableNumber);
      if (tbl && tbl.activeOrderId === updated.id) {
        tbl.state = 'COMPLETED';
      }
    }
    return updated;
  }

  async getTables() {
    return this.tables;
  }

  async updateTable(id: string, patch: Partial<TableInfo>) {
    const idx = this.tables.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    this.tables[idx] = { ...this.tables[idx], ...patch };
    return this.tables[idx];
  }

  async setTableCount(count: number): Promise<TableInfo[]> {
    const safeCount = Math.max(1, Math.min(30, Math.floor(count)));
    if (safeCount > this.tables.length) {
      for (let i = this.tables.length + 1; i <= safeCount; i++) {
        this.tables.push({ id: `T${i}`, label: `Table ${i}`, state: 'AVAILABLE' });
      }
    } else if (safeCount < this.tables.length) {
      this.tables = this.tables.slice(0, safeCount);
    }
    return this.tables;
  }

  async getBookings(istDate?: string) {
    if (!istDate) return this.bookings;
    return this.bookings.filter((b) => b.istDate === istDate);
  }

  async createBooking(booking: Omit<Booking, 'id'>) {
    const created: Booking = { ...booking, id: `BK-${Date.now().toString().slice(-4)}` };
    this.bookings.unshift(created);
    return created;
  }

  async updateBooking(id: string, patch: Partial<Booking>) {
    const idx = this.bookings.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    this.bookings[idx] = { ...this.bookings[idx], ...patch };
    return this.bookings[idx];
  }

  async getPayments(istDate?: string) {
    if (!istDate) return this.payments;
    return this.payments.filter((p) => p.istDate === istDate || p.status === 'UTR_SUBMITTED');
  }

  async createPayment(payment: Omit<PaymentRecord, 'id' | 'createdAt'>) {
    const created: PaymentRecord = {
      ...payment,
      id: `PAY-${Date.now().toString().slice(-4)}`,
      createdAt: new Date().toISOString(),
    };
    this.payments.unshift(created);
    return created;
  }

  async updatePaymentStatus(id: string, status: PaymentStatus) {
    const idx = this.payments.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    this.payments[idx].status = status;
    const order = this.orders.find((o) => o.id === this.payments[idx].orderId);
    if (order) {
      order.paymentStatus = status;
    }
    return this.payments[idx];
  }

  async getExpenses(istDate?: string) {
    if (!istDate) return this.expenses;
    return this.expenses.filter((e) => e.istDate === istDate);
  }

  async createExpense(expense: Omit<ExpenseRecord, 'id'>) {
    const created: ExpenseRecord = { ...expense, id: `EXP-${Date.now().toString().slice(-4)}` };
    this.expenses.unshift(created);
    return created;
  }

  async getStaff() {
    return this.staff;
  }

  async getOffers() {
    return this.offers;
  }

  async getAuditLogs() {
    return this.auditLogs;
  }

  async addAuditLog(log: Omit<AuditLog, 'id' | 'createdAt'>) {
    const created: AuditLog = {
      ...log,
      id: `AUD-${Date.now().toString().slice(-4)}`,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.unshift(created);
    return created;
  }

  async getSettings() {
    return this.settings;
  }

  async updateSettings(patch: Partial<StoreSettings>) {
    this.settings = { ...this.settings, ...patch };
    return this.settings;
  }

  async getWhatsAppSession() {
    return this.whatsappSession;
  }

  async saveWhatsAppSession(data: string | null) {
    this.whatsappSession = data;
  }
}

import { SheetsAdapter } from './sheets.js';

export const db: DbAdapter = config.demoMode ? new DemoAdapter() : new SheetsAdapter();
