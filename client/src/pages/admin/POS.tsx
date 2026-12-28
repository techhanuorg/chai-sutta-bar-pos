import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, PauseCircle, CheckCircle2, QrCode, Banknote, Plus, Minus, X } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { MenuItem, Order, OrderItem, PublicSettings, TableInfo } from '../../types';
import { buildKotText, printBluetoothIntent, printBrowserThermal } from '../../utils/bluetoothPrint';
import ThermalReceiptModal from '../../components/ThermalReceiptModal';

export default function POS() {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [selectedTable, setSelectedTable] = useState<string>('T1');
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

  const addToCart = (m: MenuItem, variant: 'R' | 'L' = 'R', addOn = false) => {
    if (!m.available) return;
    const isLarge = variant === 'L' && m.largePrice != null;
    const basePrice = isLarge ? m.largePrice! : m.price;
    const addOnPrice = addOn && m.addOnPrice ? m.addOnPrice : 0;
    const finalPrice = basePrice + addOnPrice;
    const variantLabel = m.largePrice != null ? (isLarge ? ' (L)' : ' (R)') : '';
    const addOnLabel = addOn && m.addOnName ? ` + ${m.addOnName}` : '';
    const cartKey = `${m.id}-${isLarge ? 'L' : 'R'}-${addOn ? 'A' : 'N'}`;
    const displayName = `${m.name}${variantLabel}${addOnLabel}`;

    setCart((prev) => {
      const ex = prev.find((i) => i.menuId === cartKey);
      if (ex) return prev.map((i) => (i.menuId === cartKey ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { menuId: cartKey, name: displayName, price: finalPrice, qty: 1, isVeg: m.isVeg }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((i) => (i.menuId === id ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0)
    );
  };

  const rawSubtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discountAmt = Math.round((rawSubtotal * discountPercent) / 100);
  const gstAmt = gstEnabled ? Math.round(((rawSubtotal - discountAmt) * 5) / 100) : 0;
  const subtotal = Math.max(0, rawSubtotal - discountAmt + gstAmt);

  const handleHoldTable = async () => {
    if (selectedTable === 'TAKEAWAY' || cart.length === 0) return;
    await apiFetch(`/api/tables/${selectedTable}`, {
      method: 'PATCH',
      body: JSON.stringify({
        state: 'HOLD',
        heldItems: cart,
        heldCustomerName: customerName,
        heldCustomerPhone: customerPhone,
      }),
    });
    setCart([]);
    loadAll();
    showToast(`${selectedTable} put on Hold`);
  };

  const handleSelectTable = (tId: string) => {
    setSelectedTable(tId);
    const tbl = tables.find((t) => t.id === tId);
    if (tbl?.state === 'HOLD' && tbl.heldItems) {
      setCart(tbl.heldItems);
      setCustomerName(tbl.heldCustomerName || 'Walk-in Guest');
      setCustomerPhone(tbl.heldCustomerPhone || '+919999999999');
    } else {
      setCart([]);
    }
  };

  const handlePlaceAndPay = async (method: 'CASH' | 'UPI') => {
    if (cart.length === 0) return;
    const order = await apiFetch<Order>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        tableNumber: selectedTable,
        orderType: selectedTable === 'TAKEAWAY' ? 'TAKEAWAY' : 'DINE_IN',
        customerName,
        customerPhone,
        items: cart,
        paymentMethod: method,
      }),
    });
    if (method === 'CASH') {
      await apiFetch(`/api/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'COMPLETED', paymentStatus: 'PAID' }),
      });
      showToast(`Token #${order.tokenNumber} settled via Cash`);
    } else {
      setUpiModalOrder(order);
    }
    setCart([]);
    loadAll();
  };

  const handlePrintThermal = (type: 'KOT' | 'BILL') => {
    if (cart.length === 0) return;
    const draftOrder: Order = {
      id: 'POS-DRAFT',
      tokenNumber: 0,
      tableNumber: selectedTable,
      orderType: selectedTable === 'TAKEAWAY' ? 'TAKEAWAY' : 'DINE_IN',
      customerName,
      customerPhone,
      items: cart,
      subtotal,
      tax: gstAmt,
      total: subtotal,
      status: 'PLACED',
      paymentMethod: 'CASH',
      paymentStatus: 'PENDING',
      createdAt: new Date().toISOString(),
      istDate: '',
    };

    if (type === 'BILL') {
      setBillModalOrder(draftOrder);
      return;
    }

    const kotText = buildKotText(draftOrder, 32);
    const isAndroid = /Android/i.test(navigator.userAgent);
    if (isAndroid) {
      printBluetoothIntent(kotText, 'THERMER');
    } else {
      printBrowserThermal(kotText, 58);
    }
    if (selectedTable !== 'TAKEAWAY') {
      void handleHoldTable();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold">POS Counter Billing</h1>
        {toast && (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            {toast}
          </span>
        )}
      </div>

      {/* Table Switcher */}
      <div className="flex flex-wrap gap-2">
        {tables.map((t) => {
          const isSelected = selectedTable === t.id;
          let pillClass = 'border-[#E3E6ED] bg-white text-slate-700';
          if (isSelected) pillClass = 'border-[#6E56CF] bg-[#6E56CF] text-white';
          else if (t.state === 'ACTIVE') pillClass = 'border-blue-400 bg-blue-50 text-blue-800 animate-pulse';
          else if (t.state === 'HOLD') pillClass = 'border-amber-400 bg-amber-50 text-amber-800';
          else if (t.state === 'COMPLETED') pillClass = 'border-emerald-400 bg-emerald-50 text-emerald-800';

          return (
            <button
              key={t.id}
              onClick={() => handleSelectTable(t.id)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${pillClass}`}
            >
              {t.id} • {t.state}
            </button>
          );
        })}
        <button
          onClick={() => handleSelectTable('TAKEAWAY')}
          className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
            selectedTable === 'TAKEAWAY'
              ? 'border-[#6E56CF] bg-[#6E56CF] text-white'
              : 'border-[#E3E6ED] bg-white text-slate-700'
          }`}
        >
          TAKEAWAY
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Menu Grid */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-2">
          {menu.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col justify-between rounded-xl border border-[#E3E6ED] bg-white p-3 ${
                !m.available ? 'opacity-50' : ''
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold text-[#141824]">{m.name}</p>
                  <p className="text-[11px] text-slate-500">{m.category}</p>
                </div>
                <span className="text-sm font-extrabold text-[#C26D2D]">₹{m.price}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  disabled={!m.available}
                  onClick={() => addToCart(m, 'R', false)}
                  className="rounded-lg bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-bold hover:bg-[#F9EDE0]"
                >
                  {m.largePrice != null ? `R ₹${m.price}` : `+ Add ₹${m.price}`}
                </button>
                {m.largePrice != null && (
                  <button
                    disabled={!m.available}
                    onClick={() => addToCart(m, 'L', false)}
                    className="rounded-lg bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-bold hover:bg-[#F9EDE0]"
                  >
                    L ₹{m.largePrice}
                  </button>
                )}
                {m.addOnName && m.addOnPrice && (
                  <button
                    disabled={!m.available}
                    onClick={() => addToCart(m, 'R', true)}
                    className="rounded-lg border border-[#E3E6ED] px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    + {m.addOnName} (+₹{m.addOnPrice})
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Bill Cart */}
        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold">Current Bill ({selectedTable})</h2>
          <div className="mt-3 space-y-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name"
              className="w-full rounded-lg border border-[#E3E6ED] px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+91XXXXXXXXXX"
              className="w-full rounded-lg border border-[#E3E6ED] px-3 py-1.5 text-xs"
            />
          </div>

          <div className="mt-4 max-h-56 space-y-2 overflow-y-auto border-t border-[#E3E6ED] pt-3">
            {cart.length === 0 ? (
              <p className="text-xs text-slate-400">Tap items on the left to add to bill.</p>
            ) : (
              cart.map((i) => (
                <div key={i.menuId} className="flex items-center justify-between text-xs">
                  <span className="font-medium">{i.name}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(i.menuId, -1)} className="rounded bg-slate-100 p-1">
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="font-bold">{i.qty}</span>
                    <button onClick={() => updateQty(i.menuId, 1)} className="rounded bg-slate-100 p-1">
                      <Plus className="h-3 w-3" />
                    </button>
                    <span className="w-12 text-right font-bold">₹{i.price * i.qty}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-4 border-t border-[#E3E6ED] pt-3">
            <div className="flex justify-between text-base font-extrabold">
              <span>Total</span>
              <span>₹{subtotal}</span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={() => handlePrintThermal('KOT')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E3E6ED] py-2 text-xs font-semibold hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" /> 1-Tap KOT
              </button>
              <button
                onClick={() => handlePrintThermal('BILL')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E3E6ED] py-2 text-xs font-semibold hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" /> 80mm Bill
              </button>
              <button
                onClick={handleHoldTable}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-100 py-2 text-xs font-bold text-amber-800"
              >
                <PauseCircle className="h-3.5 w-3.5" /> Hold Table
              </button>
              <button
                onClick={() => handlePlaceAndPay('CASH')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white"
              >
                <Banknote className="h-3.5 w-3.5" /> Cash Paid
              </button>
            </div>

            <button
              onClick={() => handlePlaceAndPay('UPI')}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#6E56CF] py-2.5 text-xs font-bold text-white"
            >
              <QrCode className="h-4 w-4" /> Show Dynamic UPI QR
            </button>
          </div>
        </div>
      </div>

      {upiModalOrder && settings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center">
            <div className="flex justify-between">
              <span className="text-xs font-bold text-[#C26D2D]">Token #{upiModalOrder.tokenNumber}</span>
              <button onClick={() => setUpiModalOrder(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-2 text-lg font-extrabold">Collect ₹{upiModalOrder.total} via UPI</h3>
            <div className="my-4 inline-flex rounded-xl border border-[#E3E6ED] p-3">
              <QRCodeSVG
                value={`upi://pay?pa=${settings.upiId}&pn=${settings.upiName}&am=${upiModalOrder.total}&cu=INR`}
                size={160}
              />
            </div>
            <button
              onClick={async () => {
                await apiFetch(`/api/orders/${upiModalOrder.id}/status`, {
                  method: 'PATCH',
                  body: JSON.stringify({ status: 'COMPLETED', paymentStatus: 'PAID' }),
                });
                setUpiModalOrder(null);
                loadAll();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white"
            >
              <CheckCircle2 className="h-4 w-4" /> Mark UPI Received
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
