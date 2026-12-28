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
  price: number; // Regular price
  largePrice?: number; // Optional Large (L) price
  addOnName?: string; // e.g., 'Sugar Free', 'With Ice Cream', 'With Cheese'
  addOnPrice?: number; // e.g., 5, 15, 20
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
  tableNumber: string; // 'T1'..'T6' or 'TAKEAWAY'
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
  createdAt: string; // ISO string
  istDate: string; // YYYY-MM-DD in Asia/Kolkata
  notes?: string;
}

export interface TableInfo {
  id: string; // T1..T6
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

export interface ExpenseRecord {
  id: string;
  title: string;
  category: string;
  amount: number;
  istDate: string;
  createdBy: string;
}

export interface StaffMember {
  id: string;
  name: string;
  phone: string;
  role: Role;
  active: boolean;
}

export interface OfferItem {
  id: string;
  code: string;
  title: string;
  discountPercent: number;
  active: boolean;
}

export interface AuditLog {
  id: string;
  actor: string;
  role: Role;
  action: string;
  details: string;
  createdAt: string;
}

export interface StoreSettings {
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
}

export function getISTDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getISTTimeHHMM(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function isCafeOpen(openTime: string, closeTime: string, now: Date = new Date()): boolean {
  const current = getISTTimeHHMM(now);
  if (openTime <= closeTime) {
    return current >= openTime && current <= closeTime;
  }
  return current >= openTime || current <= closeTime;
}
