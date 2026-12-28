export type Role = 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF';
export type OrderType = 'DINE_IN' | 'TAKEAWAY' | 'PRE_ORDER';
export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED' | 'SCHEDULED';
export type PaymentStatus = 'PENDING' | 'UTR_SUBMITTED' | 'PAID' | 'REFUNDED';
export type PaymentMethod = 'UPI' | 'CASH' | 'CARD';
export type TableState = 'AVAILABLE' | 'ACTIVE' | 'HOLD' | 'COMPLETED';

export type MenuCategory =
  | 'CHAI'
  | 'HOT COFFEE'
  | 'COLD COFFEE'
  | 'BITES'
  | 'BURGER'
  | 'MAGGI'
  | 'SANDWICH'
  | 'PIZZA'
  | 'PASTA';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  largePrice?: number;
  addOnName?: string;
  addOnPrice?: number;
  isVeg: boolean;
  available: boolean;
  image: string;
  description: string;
}

export interface OrderItem {
  menuId: string;
  name: string;
  price: number;
  qty: number;
  isVeg: boolean;
  prepared?: boolean;
}

export interface Order {
  id: string;
  tokenNumber: number;
  tableNumber: string;
  orderType: OrderType;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  utrNumber?: string;
  createdAt: string;
  istDate: string;
  notes?: string;
}

export interface TableInfo {
  id: string;
  label: string;
  state: TableState;
  activeOrderId?: string;
  heldItems?: OrderItem[];
  heldCustomerName?: string;
  heldCustomerPhone?: string;
}

export interface Booking {
  id: string;
  customerName: string;
  customerPhone: string;
  tableNumber: string;
  guests: number;
  bookingTime: string;
  istDate: string;
  type: 'TABLE' | 'TAKEAWAY_PREORDER';
  status: 'CONFIRMED' | 'SEATED' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  tokenNumber: number;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  utrNumber?: string;
  customerName: string;
  customerPhone: string;
  istDate: string;
  createdAt: string;
}

export interface PublicSettings {
  restaurantName: string;
  upiId: string;
  upiName: string;
  openTime: string;
  closeTime: string;
  timezone: string;
  taxPercent: number;
  soundAlertsEnabled: boolean;
  customPaymentQrUrl?: string;
  ownerAlertPhone?: string;
  ownerAlertGroupUrl?: string;
  connectedWhatsappNumber?: string;
  demoMode: boolean;
  isOpen: boolean;
  todayIST: string;
}

export interface AnalyticsSummary {
  selectedDate: string;
  today: { totalSales: number; orderCount: number; cashSales: number; upiSales: number };
  yesterday: { totalSales: number; orderCount: number; cashSales: number; upiSales: number };
  thisMonth: { totalSales: number; orderCount: number; cashSales: number; upiSales: number };
  selected: { totalSales: number; orderCount: number; cashSales: number; upiSales: number; bookingsCount: number };
}

export interface WhatsAppStatus {
  status: 'CONNECTED' | 'SCAN_QR' | 'RECONNECTING' | 'DISCONNECTED';
  demoMode: boolean;
  qrDataUrl: string | null;
  phoneNumber: string | null;
  lastUpdated: string;
  message: string;
}
