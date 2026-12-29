import { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, QrCode, Banknote, Plus, Minus, X, Search, Utensils, ShoppingBag, Bike } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { MenuItem, Order, OrderItem, PublicSettings, TableInfo } from '../../types';
import { buildKotText, printBluetoothIntent, printBrowserThermal } from '../../utils/bluetoothPrint';
import ThermalReceiptModal from '../../components/ThermalReceiptModal';

export default function POS() {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [selectedTable, setSelectedTable] = useState<string>('T1');
  const [viewMode, setViewMode] = useState<'TABLE_VIEW' | 'BILLING'>('TABLE_VIEW');
  const [orderMode, setOrderMode] = useState<'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'>('DINE_IN');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [customerName, setCustomerName] = useState('Walk-in Guest');
  const [customerPhone, setCustomerPhone] = useState('+919999999999');
  const [upiModalOrder, setUpiModalOrder] = useState<Order | null>(null);
  const [billModalOrder, setBillModalOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [gstEnabled, setGstEnabled] = useState(false);

  const loadAll = () => {
    apiFetch<TableInfo[]>('/api/tables').then(setTables).catch(() => {});
    apiFetch<MenuItem[]>('/api/menu').then(setMenu).catch(() => {});
    apiFetch<PublicSettings>('/api/settings/public').then(setSettings).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const selectTable = async (t: TableInfo) => {
    const label = t.label || t.id;
    setSelectedTable(label);
    setOrderMode('DINE_IN');
    setViewMode('BILLING');
    if (t.activeOrderId) {
      try {
        const existing = await apiFetch<Order>(`/api/orders/${t.activeOrderId}`);
        setCart(existing.items || []);
        setCustomerName(existing.customerName || 'Walk-in Guest');
        setCustomerPhone(existing.customerPhone || '+919999999999');
        return;
      } catch {
        // fallback to heldItems if present
      }
    }
    if (t.heldItems && t.heldItems.length > 0) {
      setCart(t.heldItems);
      setCustomerName(t.heldCustomerName || 'Walk-in Guest');
      setCustomerPhone(t.heldCustomerPhone || '+919999999999');
    } else {
      setCart([]);
      setCustomerName('Walk-in Guest');
      setCustomerPhone('+919999999999');
    }
  };

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of menu) {
      counts.set(m.category, (counts.get(m.category) || 0) + 1);
    }
    return [
      { name: 'ALL', count: menu.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({ name, count })),
    ];
  }, [menu]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((m) => {
      if (activeCategory !== 'ALL' && m.category !== activeCategory) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menu, activeCategory, search]);

  const addToCart = (m: MenuItem, variant: 'R' | 'L' = 'R', addOn = false) => {
    if (!m.available) return;
    const isLarge = variant === 'L' && m.largePrice != null;
    const basePrice = isLarge ? m.largePrice! : m.price;
    const addOnPrice = addOn && m.addOnPrice ? m.addOnPrice : 0;
    const finalPrice = basePrice + addOnPrice;
    const variantLabel = m.largePrice != null ? (isLarge ? ' (L)' : ' (R)') : '';
    const addOnLabel = addOn && m.addOnName ? ` + ${m.addOnName}` : '';
    const displayName = `${m.name}${variantLabel}${addOnLabel}`;

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.menuId === m.id && i.name === displayName);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { menuId: m.id, name: displayName, price: finalPrice, qty: 1, isVeg: m.isVeg }];
    });
  };

  const updateQty = (idx: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item, i) => (i === idx ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const gstAmount = gstEnabled ? Math.round(discountedSubtotal * 0.05) : 0;
  const grandTotal = discountedSubtotal + gstAmount;

  const placeOrder = async (paymentMethod: 'CASH' | 'UPI', openReceipt = false, printKot = false) => {
    if (cart.length === 0) {
      showToast('Add items to bill first');
      return;
    }
    const tableNum = orderMode === 'DINE_IN' ? selectedTable : orderMode;
    try {
      const order = await apiFetch<Order>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          tableNumber: tableNum,
          orderType: orderMode === 'DINE_IN' ? 'DINE_IN' : 'TAKEAWAY',
          customerName,
          customerPhone,
          items: cart,
          subtotal,
          tax: gstAmount,
          total: grandTotal,
          paymentMethod,
          paymentStatus: printKot && !openReceipt ? 'PENDING' : paymentMethod === 'CASH' ? 'PAID' : 'PENDING',
        }),
      });
      setCart([]);
      loadAll();
      showToast(`Token #${order.tokenNumber} created`);

      if (printKot) {
        const kotText = buildKotText(order);
        const isAndroid = /Android/i.test(navigator.userAgent);
        if (isAndroid) {
          printBluetoothIntent(kotText);
        } else {
          printBrowserThermal(kotText, 58);
        }
      }

      if (paymentMethod === 'UPI' && !openReceipt) {
        setUpiModalOrder(order);
      } else if (openReceipt) {
        setBillModalOrder(order);
      }
    } catch (err) {
      showToast((err as Error).message || 'Failed to create order');
    }
  };

  if (viewMode === 'TABLE_VIEW') {
    return (
      <div className="space-y-4">
        {/* Petpooja Table View Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E6ED] bg-white px-4 py-3 shadow-sm">
          <h1 className="text-base font-extrabold text-slate-900">Table View</h1>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setOrderMode('DINE_IN');
                setViewMode('BILLING');
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
            >
              + New Order
            </button>
            <button
              onClick={() => {
                setOrderMode('DELIVERY');
                setViewMode('BILLING');
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
            >
              Delivery
            </button>
            <button
              onClick={() => {
                setOrderMode('TAKEAWAY');
                setViewMode('BILLING');
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
            >
              Pick Up
            </button>
          </div>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-4 px-1 text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-slate-200 border border-slate-300" /> Blank Table
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-sky-400" /> Running Table
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-teal-400" /> Printed Table
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-amber-400" /> Running KOT Table
          </span>
        </div>

        {/* Numbered Table Grid */}
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-8">
          {tables.map((t) => {
            const label = t.label || t.id;
            const isActive = Boolean(t.activeOrderId);
            return (
              <button
                key={t.id}
                onClick={() => void selectTable(t)}
                className={`flex h-24 flex-col items-center justify-center rounded-xl border p-2 text-center transition hover:shadow-md ${
                  isActive
                    ? 'border-amber-400 bg-amber-100/80 text-amber-950'
                    : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <span className="text-sm font-extrabold">{label}</span>
                {isActive && (
                  <span className="mt-1 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                    Running KOT
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-5rem)] flex-col gap-3 overflow-hidden">
      {toast && (
        <div className="fixed right-4 top-4 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Petpooja-style Top Mode & Table Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3E6ED] bg-white px-3 py-2 shadow-sm">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setViewMode('TABLE_VIEW')}
            className="rounded-lg border border-[#E3E6ED] bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            ← Table View
          </button>
          {[
            { id: 'DINE_IN', label: 'Dine In', icon: Utensils },
            { id: 'TAKEAWAY', label: 'Pick Up', icon: ShoppingBag },
            { id: 'DELIVERY', label: 'Delivery', icon: Bike },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setOrderMode(id as 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                orderMode === id
                  ? 'bg-[#8B4513] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dish..."
            className="w-full rounded-lg border border-[#E3E6ED] bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-[#8B4513] focus:outline-none"
          />
        </div>
      </div>

      {/* Table Switcher (Dine In) */}
      {orderMode === 'DINE_IN' && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {tables.map((t) => {
            const label = t.label || t.id;
            const isSelected = selectedTable === label;
            const statusCls = t.activeOrderId
              ? 'border-amber-400 bg-amber-50 text-amber-900'
              : 'border-[#E3E6ED] bg-white text-slate-700';
            return (
              <button
                key={t.id}
                onClick={() => setSelectedTable(label)}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  isSelected ? 'ring-2 ring-[#8B4513] bg-[#FFF8F0] border-[#8B4513]' : statusCls
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* 3-Pane Petpooja Grid */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Left Pane: Categories */}
        <div className="hidden overflow-y-auto rounded-xl border border-[#E3E6ED] bg-white p-2 lg:col-span-2 lg:block">
          <p className="px-2 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Categories</p>
          <div className="space-y-1">
            {categories.map((cat) => (
              <button
                key={cat.name}
                onClick={() => setActiveCategory(cat.name)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition ${
                  activeCategory === cat.name
                    ? 'bg-[#8B4513] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span className="ml-1 text-[10px] opacity-75">{cat.count}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Center Pane: Dish Grid */}
        <div className="overflow-y-auto rounded-xl border border-[#E3E6ED] bg-white p-3 lg:col-span-6">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {filteredMenu.map((m) => (
              <div
                key={m.id}
                onClick={() => addToCart(m, 'R', false)}
                className={`cursor-pointer rounded-xl border p-2.5 transition hover:border-[#8B4513] hover:shadow-sm ${
                  m.available ? 'border-[#E3E6ED] bg-white' : 'border-red-200 bg-red-50/40 opacity-50'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span
                    className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full border ${
                      m.isVeg ? 'border-emerald-600 bg-emerald-500' : 'border-red-600 bg-red-500'
                    }`}
                  />
                  <span className="text-xs font-bold text-[#8B4513] tabular-nums">₹{m.price}</span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs font-bold text-slate-900">{m.name}</p>
                {m.largePrice && (
                  <div className="mt-2 flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => addToCart(m, 'R', false)}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold hover:bg-slate-200"
                    >
                      R ₹{m.price}
                    </button>
                    <button
                      onClick={() => addToCart(m, 'L', false)}
                      className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-200"
                    >
                      L ₹{m.largePrice}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Pane: Bill & KOT */}
        <div className="flex min-h-0 flex-col rounded-xl border border-[#E3E6ED] bg-white p-3 lg:col-span-4">
          <div className="grid grid-cols-2 gap-2 border-b border-[#E3E6ED] pb-2">
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name"
              className="rounded-lg border border-[#E3E6ED] px-2.5 py-1.5 text-xs"
            />
            <input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+91 Phone"
              className="rounded-lg border border-[#E3E6ED] px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto py-2">
            {cart.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">Tap any dish to add to bill</p>
            ) : (
              <div className="space-y-2">
                {cart.map((item, idx) => (
                  <div key={`${item.menuId}-${idx}`} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex-1 truncate font-semibold">{item.name}</span>
                    <div className="flex items-center gap-1 rounded-lg border border-[#E3E6ED] px-1 py-0.5">
                      <button onClick={() => updateQty(idx, -1)} className="p-0.5 hover:text-red-600">
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center font-bold tabular-nums">{item.qty}</span>
                      <button onClick={() => updateQty(idx, 1)} className="p-0.5 hover:text-emerald-600">
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="w-12 text-right font-bold tabular-nums">₹{item.price * item.qty}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-[#E3E6ED] pt-2 text-xs">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 font-semibold">
                <input
                  type="checkbox"
                  checked={gstEnabled}
                  onChange={(e) => setGstEnabled(e.target.checked)}
                />
                GST (5%)
              </label>
              <div className="flex items-center gap-1">
                <span>Disc %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value) || 0)}
                  className="w-12 rounded border border-[#E3E6ED] px-1.5 py-0.5 text-right tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-sm font-extrabold">
              <span>Grand Total</span>
              <span className="text-[#8B4513] tabular-nums">₹{grandTotal}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => placeOrder('CASH', false, true)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
              >
                <Printer className="h-3.5 w-3.5" />
                Hold & KOT
              </button>
              <button
                onClick={() => placeOrder('CASH', true, false)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Banknote className="h-3.5 w-3.5" />
                Cash & Print
              </button>
            </div>
            <button
              onClick={() => placeOrder('UPI', false, false)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#8B4513] py-2.5 text-xs font-bold text-white hover:bg-[#72380f]"
            >
              <QrCode className="h-3.5 w-3.5" />
              UPI QR & Pay
            </button>
          </div>
        </div>
      </div>

      {/* UPI QR Modal */}
      {upiModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-white p-5 text-center shadow-xl">
            <div className="flex items-center justify-between pb-2">
              <h3 className="text-sm font-bold">UPI Payment — Token #{upiModalOrder.tokenNumber}</h3>
              <button onClick={() => setUpiModalOrder(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="my-3 flex justify-center">
              <QRCodeSVG
                value={`upi://pay?pa=${settings?.upiId || 'csb.demo@okaxis'}&pn=${encodeURIComponent(
                  settings?.upiName || 'Chai Sutta Bar'
                )}&am=${upiModalOrder.total}&cu=INR`}
                size={180}
              />
            </div>
            <p className="text-lg font-extrabold text-[#8B4513]">₹{upiModalOrder.total}</p>
            <button
              onClick={() => {
                setBillModalOrder(upiModalOrder);
                setUpiModalOrder(null);
              }}
              className="mt-3 w-full rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white"
            >
              Print Final Bill
            </button>
          </div>
        </div>
      )}

      {billModalOrder && (
        <ThermalReceiptModal order={billModalOrder} onClose={() => setBillModalOrder(null)} />
      )}
    </div>
  );
}
