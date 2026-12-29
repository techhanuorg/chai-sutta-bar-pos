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
  addStaff(member: Omit<StaffMember, 'id'>): Promise<StaffMember>;
  removeStaff(id: string): Promise<boolean>;
  getOffers(): Promise<OfferItem[]>;
  getAuditLogs(): Promise<AuditLog[]>;
  addAuditLog(log: Omit<AuditLog, 'id' | 'createdAt'>): Promise<AuditLog>;

  getSettings(): Promise<StoreSettings>;
  updateSettings(patch: Partial<StoreSettings>): Promise<StoreSettings>;

  getWhatsAppSession(): Promise<string | null>;
  saveWhatsAppSession(data: string | null): Promise<void>;
}

const IMG_CHAI = 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=400&q=80';
const IMG_HOT_COFFEE = 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=80';
const IMG_COLD_COFFEE = 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=400&q=80';
const IMG_BITES = 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=400&q=80';
const IMG_BURGER = 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=400&q=80';
const IMG_MAGGI = 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=80';
const IMG_SANDWICH = 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=400&q=80';
const IMG_PIZZA = 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=400&q=80';
const IMG_PASTA = 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=400&q=80';

const DEMO_MENU: MenuItem[] = [
  // 1. CHAI (Add-on: Sugar Free +₹5, Variants: Regular R / Large L)
  { id: 'chai-1', name: 'Adrak Chai', category: 'CHAI', price: 20, largePrice: 40, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_CHAI, description: 'Freshly crushed ginger brewed in clay kulhad.' },
  { id: 'chai-2', name: 'Chocolate Chai', category: 'CHAI', price: 20, largePrice: 40, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_CHAI, description: 'Signature CSB kulhad chai infused with rich cocoa.' },
  { id: 'chai-3', name: 'Rose Chai', category: 'CHAI', price: 20, largePrice: 40, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_CHAI, description: 'Aromatic rose-infused kulhad chai.' },
  { id: 'chai-4', name: 'Elaichi Chai', category: 'CHAI', price: 26, largePrice: 53, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_CHAI, description: 'Fragrant green cardamom brewed in creamy milk.' },
  { id: 'chai-5', name: 'Paan Chai', category: 'CHAI', price: 26, largePrice: 53, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_CHAI, description: 'Refreshing betel leaf twist on classic kulhad chai.' },
  { id: 'chai-6', name: 'Gud Chai', category: 'CHAI', price: 26, largePrice: 53, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_CHAI, description: 'Traditional jaggery-sweetened kulhad chai.' },
  { id: 'chai-7', name: 'Kesar Chai', category: 'CHAI', price: 33, largePrice: 66, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_CHAI, description: 'Royal saffron strands simmered in velvety kulhad chai.' },
  { id: 'chai-8', name: 'Masala Chai', category: 'CHAI', price: 33, largePrice: 66, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_CHAI, description: 'Traditional Indian spices blended with kadak chai.' },
  { id: 'chai-9', name: 'Lemon Chai', category: 'CHAI', price: 33, largePrice: 66, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_CHAI, description: 'Zesty lemon-spiced tea.' },

  // 2. HOT COFFEE (Add-on: Sugar Free +₹5, Variants: R / L except Black Hot Coffee)
  { id: 'hc-1', name: 'Regular Coffee', category: 'HOT COFFEE', price: 26, largePrice: 53, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_HOT_COFFEE, description: 'Classic frothy hot coffee.' },
  { id: 'hc-2', name: 'Strong Hot Coffee', category: 'HOT COFFEE', price: 33, largePrice: 66, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_HOT_COFFEE, description: 'Extra-strong house roast hot coffee.' },
  { id: 'hc-3', name: 'Chocolate Hot Coffee', category: 'HOT COFFEE', price: 33, largePrice: 66, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_HOT_COFFEE, description: 'Hot coffee blended with rich chocolate.' },
  { id: 'hc-4', name: 'Black Hot Coffee', category: 'HOT COFFEE', price: 40, addOnName: 'Sugar Free', addOnPrice: 5, isVeg: true, available: true, image: IMG_HOT_COFFEE, description: 'Pure bold black coffee (Regular only).' },

  // 3. COLD COFFEE (Add-on: With Ice Cream +₹15)
  { id: 'cc-1', name: 'Cold Coffee', category: 'COLD COFFEE', price: 120, addOnName: 'With Ice Cream', addOnPrice: 15, isVeg: true, available: true, image: IMG_COLD_COFFEE, description: 'Thick blended classic cold coffee.' },
  { id: 'cc-2', name: 'Strong Cold Coffee', category: 'COLD COFFEE', price: 131, addOnName: 'With Ice Cream', addOnPrice: 15, isVeg: true, available: true, image: IMG_COLD_COFFEE, description: 'Double-shot chilled espresso blend.' },
  { id: 'cc-3', name: 'Chocolate Cold Coffee', category: 'COLD COFFEE', price: 142, addOnName: 'With Ice Cream', addOnPrice: 15, isVeg: true, available: true, image: IMG_COLD_COFFEE, description: 'Chilled coffee swirled with chocolate.' },
  { id: 'cc-4', name: 'Brownie Cold Coffee', category: 'COLD COFFEE', price: 153, addOnName: 'With Ice Cream', addOnPrice: 15, isVeg: true, available: true, image: IMG_COLD_COFFEE, description: 'Rich fudge brownie blended into cold coffee.' },
  { id: 'cc-5', name: 'CSB Special Cold Coffee', category: 'COLD COFFEE', price: 164, addOnName: 'With Ice Cream', addOnPrice: 15, isVeg: true, available: true, image: IMG_COLD_COFFEE, description: 'Signature CSB loaded cold coffee.' },

  // 4. BITES
  { id: 'bite-1', name: 'Maska Bun', category: 'BITES', price: 43, isVeg: true, available: true, image: IMG_BITES, description: 'Soft toasted bun layered with salted butter.' },
  { id: 'bite-2', name: 'Corn Chaat', category: 'BITES', price: 76, isVeg: true, available: true, image: IMG_BITES, description: 'Spiced sweet corn tossed with lemon and masala.' },
  { id: 'bite-3', name: 'Cheese Garlic Bread', category: 'BITES', price: 87, isVeg: true, available: true, image: IMG_BITES, description: 'Toasted garlic bread topped with melted cheese.' },
  { id: 'bite-4', name: 'French Fries', category: 'BITES', price: 98, isVeg: true, available: true, image: IMG_BITES, description: 'Crispy golden salted fries.' },
  { id: 'bite-5', name: 'Peri-Peri French Fries', category: 'BITES', price: 120, isVeg: true, available: true, image: IMG_BITES, description: 'Crispy fries tossed in fiery peri-peri spice.' },
  { id: 'bite-6', name: 'Cheese Chilli Toast', category: 'BITES', price: 131, isVeg: true, available: true, image: IMG_BITES, description: 'Crispy toast loaded with cheese and green chillies.' },
  { id: 'bite-7', name: 'Extra Loaded Fries', category: 'BITES', price: 142, isVeg: true, available: true, image: IMG_BITES, description: 'Fries loaded with liquid cheese and sauces.' },
  { id: 'bite-8', name: 'Cheesy Nuggets', category: 'BITES', price: 153, isVeg: true, available: true, image: IMG_BITES, description: 'Golden fried cheese-filled nuggets.' },

  // 5. BURGER (Add-on: With Cheese +₹20)
  { id: 'burg-1', name: 'Veg Burger', category: 'BURGER', price: 87, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_BURGER, description: 'Crispy herb patty with fresh veggies and mayo.' },
  { id: 'burg-2', name: 'Veg CSB Special Burger', category: 'BURGER', price: 98, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_BURGER, description: 'CSB house special double-sauce veg burger.' },
  { id: 'burg-3', name: 'Aloo Tikki Burger', category: 'BURGER', price: 131, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_BURGER, description: 'Spiced aloo tikki patty with tangy sauces.' },

  // 6. MAGGI (Add-on: With Cheese +₹20)
  { id: 'mag-1', name: 'Plain Maggi', category: 'MAGGI', price: 76, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_MAGGI, description: 'Steaming hot classic masala Maggi.' },
  { id: 'mag-2', name: 'Double Masala Maggi', category: 'MAGGI', price: 98, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_MAGGI, description: 'Extra spicy double-masala Maggi.' },
  { id: 'mag-3', name: 'Vegetable Maggi', category: 'MAGGI', price: 109, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_MAGGI, description: 'Maggi cooked with fresh crunchy veggies.' },
  { id: 'mag-4', name: 'Tandoori Maggi', category: 'MAGGI', price: 131, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_MAGGI, description: 'Smoky tandoori-spiced Maggi.' },
  { id: 'mag-5', name: 'Butter Cheese Paneer Maggi', category: 'MAGGI', price: 142, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_MAGGI, description: 'Rich butter & paneer cubes in cheesy Maggi.' },
  { id: 'mag-6', name: 'CSB Peri-Peri Tadka Maggi', category: 'MAGGI', price: 153, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_MAGGI, description: 'Fiery peri-peri tadka Maggi.' },

  // 7. SANDWICH (Add-on: With Cheese +₹20)
  { id: 'sand-1', name: 'Corn Masala Sandwich', category: 'SANDWICH', price: 87, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_SANDWICH, description: 'Spiced sweet corn grilled sandwich.' },
  { id: 'sand-2', name: 'Veggie Grilled Sandwich', category: 'SANDWICH', price: 98, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_SANDWICH, description: 'Classic grilled vegetable sandwich.' },
  { id: 'sand-3', name: 'Corn Mayo Sandwich', category: 'SANDWICH', price: 98, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_SANDWICH, description: 'Creamy corn & mayo grilled sandwich.' },
  { id: 'sand-4', name: 'Cheese Chutney Sandwich', category: 'SANDWICH', price: 98, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_SANDWICH, description: 'Mint chutney & cheese grilled sandwich.' },
  { id: 'sand-5', name: 'Paneer Taka Tak Sandwich', category: 'SANDWICH', price: 120, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_SANDWICH, description: 'Spicy taka-tak paneer stuffed sandwich.' },
  { id: 'sand-6', name: 'Mayo Delight Sandwich', category: 'SANDWICH', price: 120, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_SANDWICH, description: 'Rich creamy mayo & veggie delight.' },
  { id: 'sand-7', name: 'Desi Masala Sandwich', category: 'SANDWICH', price: 131, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_SANDWICH, description: 'Desi spiced potato & veggie grilled sandwich.' },
  { id: 'sand-8', name: 'Paneer Bhurji Sandwich', category: 'SANDWICH', price: 153, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_SANDWICH, description: 'Loaded scrambled paneer bhurji sandwich.' },

  // 8. PIZZA
  { id: 'piz-1', name: 'Margherita Pizza', category: 'PIZZA', price: 131, isVeg: true, available: true, image: IMG_PIZZA, description: 'Classic mozzarella & tangy tomato pizza.' },
  { id: 'piz-2', name: 'Onion Pizza', category: 'PIZZA', price: 142, isVeg: true, available: true, image: IMG_PIZZA, description: 'Crisp caramelized onions & cheese.' },
  { id: 'piz-3', name: 'Veggie Delight Pizza', category: 'PIZZA', price: 153, isVeg: true, available: true, image: IMG_PIZZA, description: 'Loaded with capsicum, onion, tomato & cheese.' },
  { id: 'piz-4', name: 'Sweet Corn Pizza', category: 'PIZZA', price: 153, isVeg: true, available: true, image: IMG_PIZZA, description: 'Golden sweet corn & mozzarella.' },
  { id: 'piz-5', name: 'Paneer Wrapped Pizza', category: 'PIZZA', price: 164, isVeg: true, available: true, image: IMG_PIZZA, description: 'Spiced paneer cubes & rich cheese.' },
  { id: 'piz-6', name: 'Extra Cheese Loaded Pizza', category: 'PIZZA', price: 175, isVeg: true, available: true, image: IMG_PIZZA, description: 'Double mozzarella cheese burst.' },
  { id: 'piz-7', name: 'CSB Special Pizza', category: 'PIZZA', price: 186, isVeg: true, available: true, image: IMG_PIZZA, description: 'House special loaded veg & paneer pizza.' },
  { id: 'piz-8', name: 'Kulhad Pizza', category: 'PIZZA', price: 197, isVeg: true, available: true, image: IMG_PIZZA, description: 'Signature baked kulhad pizza.' },

  // 9. PASTA (Add-on: With Cheese +₹20)
  { id: 'pas-1', name: 'Red Sauce Pasta', category: 'PASTA', price: 131, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_PASTA, description: 'Tangy arrabbiata penne pasta.' },
  { id: 'pas-2', name: 'Baked Cheese Pasta', category: 'PASTA', price: 153, addOnName: 'With Cheese', addOnPrice: 20, isVeg: true, available: true, image: IMG_PASTA, description: 'Oven-baked creamy cheese pasta.' },
];

export class DemoAdapter implements DbAdapter {
  private menu: MenuItem[] = [...DEMO_MENU];
  private orders: Order[] = [];
  private tables: TableInfo[] = [];
  private bookings: Booking[] = [];
  private payments: PaymentRecord[] = [];
  private expenses: ExpenseRecord[] = [];
  private staff: StaffMember[] = [
    { id: 'st-0', name: 'Owner', phone: '+918470901434', role: 'OWNER', active: true },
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
      { id: 'T1', label: 'Table 1', state: config.demoMode ? 'ACTIVE' : 'AVAILABLE', activeOrderId: config.demoMode ? 'ORD-101' : undefined },
      {
        id: 'T2',
        label: 'Table 2',
        state: config.demoMode ? 'HOLD' : 'AVAILABLE',
        ...(config.demoMode
          ? {
              heldCustomerName: 'Rahul (Hold)',
              heldCustomerPhone: '+919899887766',
              heldItems: [
                { menuId: 'm-chai-2', name: 'Adrak Chai', price: 15, qty: 3, isVeg: true },
                { menuId: 'm-bite-1', name: 'Bun Maska', price: 30, qty: 1, isVeg: true },
              ],
            }
          : {}),
      },
      { id: 'T3', label: 'Table 3', state: config.demoMode ? 'ACTIVE' : 'AVAILABLE', activeOrderId: config.demoMode ? 'ORD-102' : undefined },
      { id: 'T4', label: 'Table 4', state: config.demoMode ? 'COMPLETED' : 'AVAILABLE', activeOrderId: config.demoMode ? 'ORD-103' : undefined },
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

  async addStaff(member: Omit<StaffMember, 'id'>): Promise<StaffMember> {
    const created: StaffMember = { ...member, id: `st-${Date.now()}` };
    this.staff.push(created);
    return created;
  }

  async removeStaff(id: string): Promise<boolean> {
    const idx = this.staff.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    this.staff.splice(idx, 1);
    return true;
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
