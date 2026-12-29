import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag, Plus, Minus, X, Clock } from 'lucide-react';
import { apiFetch } from '../api/client';
import { MenuItem, Order, OrderType, PublicSettings } from '../types';
import { useCart } from '../context/CartContext';

const CATEGORIES = [
  'All',
  'CHAI',
  'HOT COFFEE',
  'COLD COFFEE',
  'BITES',
  'BURGER',
  'MAGGI',
  'SANDWICH',
  'PIZZA',
  'PASTA',
] as const;

export default function Menu() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tableParam = searchParams.get('table');
  const detectedTable = tableParam ? `T${tableParam}` : 'TAKEAWAY';

  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [offers, setOffers] = useState<Array<{ id: string; code: string; title: string; discountPercent: number }>>([]);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+91');
  const [orderType, setOrderType] = useState<OrderType>(tableParam ? 'DINE_IN' : 'DINE_IN');
  const [selectedTable, setSelectedTable] = useState<string>(tableParam ? `T${tableParam}` : '');
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CASH'>('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { items, addItem, updateQty, clearCart, totalItems, subtotal } = useCart();
  const [selectedVariants, setSelectedVariants] = useState<Record<string, 'R' | 'L'>>({});
  const [selectedAddOns, setSelectedAddOns] = useState<Record<string, boolean>>({});
  const [kulhadTheme, setKulhadTheme] = useState(true);
  const [customNote, setCustomNote] = useState('Normal');
  const [tipAmount, setTipAmount] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState('');
  const [flyingItems, setFlyingItems] = useState<Array<{ id: number; src: string; x: number; y: number }>>([]);

  useEffect(() => {
    apiFetch<MenuItem[]>('/api/menu').then(setMenu).catch(() => {});
    apiFetch<PublicSettings>('/api/settings/public').then(setSettings).catch(() => {});
    apiFetch<Array<{ id: string; code: string; title: string; discountPercent: number }>>('/api/offers/public')
      .then(setOffers)
      .catch(() => {});
  }, []);

  // 300ms debounced search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim().toLowerCase()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      const matchCat = activeCategory === 'All' || item.category === activeCategory;
      const matchSearch =
        !debouncedSearch ||
        item.name.toLowerCase().includes(debouncedSearch) ||
        item.description.toLowerCase().includes(debouncedSearch);
      return matchCat && matchSearch;
    });
  }, [menu, activeCategory, debouncedSearch]);

  const handlePlaceOrder = async () => {
    setError('');
    if (orderType === 'DINE_IN' && !selectedTable) {
      setError('Please select your Table first.');
      setTablePickerOpen(true);
      return;
    }
    if (!customerName.trim()) {
      setError('Please enter your name.');
      return;
    }
    const digits = customerPhone.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    const normalizedPhone = `+91${digits}`;
    setSubmitting(true);
    try {
      const order = await apiFetch<Order>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          tableNumber: orderType === 'DINE_IN' ? selectedTable : 'TAKEAWAY',
          orderType,
          customerName: customerName.trim(),
          customerPhone: normalizedPhone,
          items,
          paymentMethod,
          notes: `${customNote}${tipAmount > 0 ? ` | Tip: ₹${tipAmount}` : ''}`,
        }),
      });
      clearCart();
      setDrawerOpen(false);
      navigate(`/track/${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`min-h-screen pb-24 transition-colors ${kulhadTheme ? 'bg-[#1C140F] text-[#F9EDE0]' : 'bg-[#F5F7FA] text-[#141824]'}`}>
      <header className={`sticky top-0 z-20 border-b px-4 py-3.5 ${kulhadTheme ? 'border-[#3A281E] bg-[#261B14]' : 'border-[#E3E6ED] bg-white'}`}>
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">
              {settings?.restaurantName || 'Chai Sutta Bar'}
            </h1>
            <p className="text-xs opacity-70">
              {tableParam ? `Ordering for Table ${tableParam}` : 'Digital QR Menu'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setKulhadTheme(!kulhadTheme)}
              className="rounded-full border border-[#C26D2D]/40 px-3 py-1 text-xs font-bold text-[#C26D2D]"
            >
              {kulhadTheme ? '☀️ Light' : '🌙 Kulhad Dark'}
            </button>
            {settings && !settings.isOpen && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                <Clock className="h-3.5 w-3.5" /> Closed • Scheduled
              </span>
            )}
          </div>
        </div>

        <div className="mx-auto mt-3 max-w-5xl">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search kulhad chai, maggi, shakes..."
              className="w-full rounded-xl border border-[#E3E6ED] bg-[#F5F7FA] py-2 pl-9 pr-4 text-sm focus:border-[#C26D2D] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeCategory === cat
                    ? 'bg-[#C26D2D] text-white'
                    : 'border border-[#E3E6ED] bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMenu.map((item) => {
            const variant = selectedVariants[item.id] || 'R';
            const addOn = Boolean(selectedAddOns[item.id]);
            const displayPrice =
              (variant === 'L' && item.largePrice != null ? item.largePrice : item.price) +
              (addOn && item.addOnPrice ? item.addOnPrice : 0);

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border border-[#E3E6ED] bg-white p-3.5 shadow-sm ${
                  !item.available ? 'opacity-60' : ''
                }`}
              >
                <div className="flex gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="h-20 w-20 rounded-xl object-cover bg-slate-100"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full ${
                          item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                        }`}
                      />
                      <h3 className="text-sm font-bold text-[#141824]">{item.name}</h3>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.description}</p>
                    <p className="mt-1.5 text-sm font-extrabold text-[#141824]">₹{displayPrice}</p>
                  </div>
                </div>

                {item.available && (item.largePrice != null || item.addOnName) && (
                  <div className="mt-2.5 space-y-1.5 border-t border-[#E3E6ED] pt-2">
                    {item.largePrice != null && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedVariants((p) => ({ ...p, [item.id]: 'R' }))}
                          className={`flex-1 rounded-lg py-1 text-[11px] font-bold ${
                            variant === 'R'
                              ? 'bg-[#141824] text-white'
                              : 'border border-[#E3E6ED] text-slate-600'
                          }`}
                        >
                          Regular ₹{item.price}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedVariants((p) => ({ ...p, [item.id]: 'L' }))}
                          className={`flex-1 rounded-lg py-1 text-[11px] font-bold ${
                            variant === 'L'
                              ? 'bg-[#141824] text-white'
                              : 'border border-[#E3E6ED] text-slate-600'
                          }`}
                        >
                          Large ₹{item.largePrice}
                        </button>
                      </div>
                    )}
                    {item.addOnName && item.addOnPrice && (
                      <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={addOn}
                          onChange={(e) =>
                            setSelectedAddOns((p) => ({ ...p, [item.id]: e.target.checked }))
                          }
                          className="rounded border-slate-300 text-[#C26D2D]"
                        />
                        {item.addOnName} (+₹{item.addOnPrice})
                      </label>
                    )}
                  </div>
                )}

                <div className="mt-3 flex justify-end">
                  {!item.available ? (
                    <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
                      Out of Stock
                    </span>
                  ) : (
                    <button
                      onClick={() => addItem(item, { variant, addOn })}
                      className="rounded-lg bg-[#C26D2D] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#A5571E]"
                    >
                      + Add ₹{displayPrice}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {totalItems > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-30 mx-auto max-w-md px-4">
          <button
            onClick={() => setDrawerOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[#141824] px-5 py-3.5 text-white shadow-lg"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <ShoppingBag className="h-4 w-4 text-[#C26D2D]" />
              {totalItems} {totalItems === 1 ? 'Item' : 'Items'} • ₹{subtotal}
            </span>
            <span className="text-sm font-bold text-[#F9EDE0]">View Cart →</span>
          </button>
        </div>
      )}

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
          <div className="w-full max-w-md rounded-t-2xl bg-white p-5 text-slate-900 sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#E3E6ED] pb-3">
              <h2 className="text-base font-bold text-slate-900">Your Order</h2>
              <button onClick={() => setDrawerOpen(false)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
              {items.map((i) => (
                <div key={i.menuId} className="flex items-center justify-between text-sm">
                  <span>
                    {i.name} × {i.qty}
                  </span>
                  <span className="font-semibold">₹{i.price * i.qty}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-3 border-t border-[#E3E6ED] pt-3">
              <div className="grid grid-cols-3 gap-2">
                {(['DINE_IN', 'TAKEAWAY', 'PRE_ORDER'] as OrderType[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setOrderType(t)}
                    className={`rounded-lg py-1.5 text-xs font-semibold ${
                      orderType === t
                        ? 'bg-[#6E56CF] text-white'
                        : 'border border-[#E3E6ED] text-slate-600'
                    }`}
                  >
                    {t.replace('_', ' ')}
                  </button>
                ))}
              </div>

              {orderType === 'DINE_IN' && !tableParam && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Select Table</label>
                  <select
                    value={selectedTable}
                    onChange={(e) => setSelectedTable(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E3E6ED] bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                  >
                    {Array.from({ length: (settings as { tableCount?: number } | null)?.tableCount || 15 }, (_, i) => `T${i + 1}`).map((t) => (
                      <option key={t} value={t}>
                        Table {t.replace('T', '')}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <input
                type="text"
                placeholder="Your Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-[#E3E6ED] px-3 py-2 text-sm"
              />
              <input
                type="tel"
                placeholder="+91XXXXXXXXXX"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full rounded-xl border border-[#E3E6ED] px-3 py-2 text-sm text-[#141824]"
              />

              <div className="flex flex-wrap gap-1.5">
                {['Normal', 'Less Sugar', 'Extra Kadak', 'No Ice', 'Less Spicy'].map((pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => setCustomNote(pref)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      customNote === pref
                        ? 'bg-[#C26D2D] text-white'
                        : 'border border-[#E3E6ED] text-slate-600'
                    }`}
                  >
                    {pref}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="font-semibold">Add Tip:</span>
                <div className="flex gap-1.5">
                  {[0, 10, 20, 50].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTipAmount(t)}
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        tipAmount === t ? 'bg-[#6E56CF] text-white' : 'border border-[#E3E6ED]'
                      }`}
                    >
                      {t === 0 ? 'None' : `₹${t}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                {(['UPI', 'CASH'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setPaymentMethod(m)}
                    className={`flex-1 rounded-xl py-2 text-xs font-semibold ${
                      paymentMethod === m
                        ? 'bg-[#C26D2D] text-white'
                        : 'border border-[#E3E6ED] text-slate-600'
                    }`}
                  >
                    Pay via {m}
                  </button>
                ))}
              </div>

              {error && <p className="text-xs font-medium text-red-600">{error}</p>}

              <button
                disabled={submitting}
                onClick={handlePlaceOrder}
                className="w-full rounded-xl bg-[#141824] py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {submitting ? 'Placing Order...' : `Place Order • ₹${subtotal}`}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Tactile 3D Table Picker Bottom Sheet */}
      {tablePickerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-base font-extrabold">🪑 Select Your Table</h3>
              <button onClick={() => setTablePickerOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedTable('TAKEAWAY');
                setOrderType('TAKEAWAY');
                setTablePickerOpen(false);
              }}
              className={`mb-3 w-full rounded-xl border py-2.5 text-xs font-extrabold transition active:scale-95 ${
                selectedTable === 'TAKEAWAY'
                  ? 'border-[#8B4513] bg-[#8B4513] text-white shadow'
                  : 'border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              Takeaway / Counter Pickup
            </button>
            <div className="grid grid-cols-4 gap-2">
              {Array.from(
                { length: (settings as { tableCount?: number } | null)?.tableCount || 12 },
                (_, i) => `T${i + 1}`
              ).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setSelectedTable(t);
                    setOrderType('DINE_IN');
                    setTablePickerOpen(false);
                  }}
                  className={`rounded-xl border py-3 text-xs font-extrabold shadow-sm transition active:scale-95 ${
                    selectedTable === t
                      ? 'border-[#8B4513] bg-[#8B4513] text-white'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-amber-50'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
