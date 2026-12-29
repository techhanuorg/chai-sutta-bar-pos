import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MenuItem, PublicSettings } from '../../types';

interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  istDate: string;
  createdBy: string;
}

interface Staff {
  id: string;
  name: string;
  phone: string;
  role: string;
  active: boolean;
}

interface Offer {
  id: string;
  code: string;
  title: string;
  discountPercent: number;
  active: boolean;
}

interface AuditLog {
  id: string;
  actor: string;
  role: string;
  action: string;
  details: string;
  createdAt: string;
}

type Tab = 'menu' | 'expenses' | 'staff' | 'offers' | 'inventory' | 'reconciliation' | 'audit' | 'settings';

export default function Management() {
  const [tab, setTab] = useState<Tab>('menu');
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('CHAI');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemVeg, setNewItemVeg] = useState(true);
  const [newOwnerPin, setNewOwnerPin] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState('');
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [saved, setSaved] = useState(false);

  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('Ingredients');
  const [expAmount, setExpAmount] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('+91');
  const [staffRole, setStaffRole] = useState<'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF'>('STAFF');

  const load = () => {
    apiFetch<MenuItem[]>('/api/menu').then(setMenu).catch(() => {});
    apiFetch<PublicSettings>('/api/settings/public').then(setSettings).catch(() => {});
    apiFetch<Expense[]>('/api/expenses').then(setExpenses).catch(() => {});
    apiFetch<Staff[]>('/api/staff').then(setStaff).catch(() => {});
    apiFetch<Offer[]>('/api/offers').then(setOffers).catch(() => {});
    apiFetch<AuditLog[]>('/api/audit-logs').then(setAuditLogs).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const toggleAvailability = async (item: MenuItem) => {
    await apiFetch(`/api/menu/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ available: !item.available }),
    });
    load();
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !expAmount) return;
    await apiFetch('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({ title: expTitle.trim(), category: expCategory, amount: Number(expAmount) }),
    });
    setExpTitle('');
    setExpAmount('');
    load();
  };

  const addStaffMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim() || !/^\+91\d{10}$/.test(staffPhone.trim())) return;
    await apiFetch('/api/staff', {
      method: 'POST',
      body: JSON.stringify({ name: staffName.trim(), phone: staffPhone.trim(), role: staffRole }),
    });
    setStaffName('');
    setStaffPhone('+91');
    load();
  };

  const removeStaffMember = async (id: string) => {
    await apiFetch(`/api/staff/${id}`, { method: 'DELETE' });
    load();
  };

  const saveSettings = async () => {
    if (!settings) return;
    await apiFetch('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        upiId: settings.upiId,
        openTime: settings.openTime,
        closeTime: settings.closeTime,
        customPaymentQrUrl: settings.customPaymentQrUrl || '',
        ownerAlertPhone: settings.ownerAlertPhone || '',
        ownerAlertGroupUrl: settings.ownerAlertGroupUrl || '',
      }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const TABS: { id: Tab; label: string }[] = [
    { id: 'menu', label: 'Menu' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'expenses', label: 'Expenses' },
    { id: 'staff', label: 'Staff' },
    { id: 'offers', label: 'Offers' },
    { id: 'reconciliation', label: 'Reconciliation' },
    { id: 'audit', label: 'Audit Logs' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-extrabold">Store Management</h1>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
              tab === t.id
                ? 'bg-[#6E56CF] text-white'
                : 'border border-[#E3E6ED] bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'menu' && (
        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold">Menu Manager (Add Dish, Edit Price & Stock)</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newItemName.trim() || !Number(newItemPrice)) return;
              await apiFetch('/api/menu', {
                method: 'POST',
                body: JSON.stringify({
                  name: newItemName.trim(),
                  category: newItemCategory,
                  price: Number(newItemPrice),
                  isVeg: newItemVeg,
                  available: true,
                }),
              });
              setNewItemName('');
              setNewItemPrice('');
              load();
            }}
            className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#E3E6ED] bg-slate-50 p-3 text-xs"
          >
            <select
              value={newItemCategory}
              onChange={(e) => setNewItemCategory(e.target.value)}
              className="rounded-lg border border-[#E3E6ED] bg-white px-2.5 py-1.5 font-semibold"
            >
              {['CHAI', 'HOT COFFEE', 'COLD COFFEE', 'BITES', 'BURGER', 'MAGGI', 'SANDWICH', 'PIZZA', 'PASTA'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="New Dish Name"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="min-w-[160px] flex-1 rounded-lg border border-[#E3E6ED] bg-white px-2.5 py-1.5"
              required
            />
            <input
              type="number"
              min={1}
              placeholder="₹ Price"
              value={newItemPrice}
              onChange={(e) => setNewItemPrice(e.target.value)}
              className="w-24 rounded-lg border border-[#E3E6ED] bg-white px-2.5 py-1.5"
              required
            />
            <label className="flex items-center gap-1 font-semibold">
              <input type="checkbox" checked={newItemVeg} onChange={(e) => setNewItemVeg(e.target.checked)} />
              Veg
            </label>
            <button
              type="submit"
              className="rounded-lg bg-[#8B4513] px-3 py-1.5 font-bold text-white hover:bg-[#72380f]"
            >
              + Add Dish
            </button>
          </form>
          <div className="mt-3 divide-y divide-[#E3E6ED]">
            {menu.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-bold">{m.name}</p>
                  <p className="text-slate-500">
                    {m.category} • ₹{m.price}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    defaultValue={m.price}
                    onBlur={async (e) => {
                      const val = Number(e.target.value);
                      if (val > 0 && val !== m.price) {
                        await apiFetch(`/api/menu/${m.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ price: val }),
                        });
                        load();
                      }
                    }}
                    className="w-16 rounded-lg border border-[#E3E6ED] px-2 py-1 text-right font-bold tabular-nums"
                    title="Edit exact ₹ price"
                  />
                  <button
                    onClick={async () => {
                      const nextPrice = Math.max(5, m.price - 10);
                      await apiFetch(`/api/menu/${m.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ price: nextPrice }),
                      });
                      load();
                    }}
                    className="rounded-lg border border-[#E3E6ED] px-2 py-1 font-bold hover:bg-slate-50"
                    title="Decrease price by ₹10"
                  >
                    - ₹10
                  </button>
                  <button
                    onClick={async () => {
                      const nextPrice = m.price + 10;
                      await apiFetch(`/api/menu/${m.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ price: nextPrice }),
                      });
                      load();
                    }}
                    className="rounded-lg border border-[#E3E6ED] px-2 py-1 font-bold hover:bg-slate-50"
                    title="Increase price by ₹10"
                  >
                    + ₹10
                  </button>
                  <button
                    onClick={() => toggleAvailability(m)}
                    className={`rounded-full px-3 py-1 font-bold ${
                      m.available ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {m.available ? 'In Stock' : 'Out of Stock'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold">Kitchen Inventory</h2>
          <div className="mt-3 divide-y divide-[#E3E6ED] text-xs">
            {[
              { item: 'Clay Kulhads (Small)', stock: '420 pcs', status: 'Healthy' },
              { item: 'Assam Tea Leaves', stock: '4.5 kg', status: 'Healthy' },
              { item: 'Full Cream Milk', stock: '18 L', status: 'Reorder Soon' },
              { item: 'Cheese Slices & Mozzarella', stock: '3.2 kg', status: 'Healthy' },
            ].map((inv) => (
              <div key={inv.item} className="flex items-center justify-between py-2.5">
                <span className="font-bold">{inv.item}</span>
                <span className="text-slate-500">{inv.stock}</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                  {inv.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="space-y-4">
          <form onSubmit={addExpense} className="flex flex-wrap gap-2 rounded-2xl border border-[#E3E6ED] bg-white p-4">
            <input
              type="text"
              placeholder="Expense Title"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              className="flex-1 rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
            />
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              className="rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
            >
              <option>Ingredients</option>
              <option>Packaging</option>
              <option>Utilities</option>
            </select>
            <input
              type="number"
              placeholder="Amount (₹)"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              className="w-28 rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-xl bg-[#6E56CF] px-4 py-2 text-xs font-bold text-white">
              Add Expense
            </button>
          </form>

          <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold">Recent Expenses</h2>
            <div className="mt-3 divide-y divide-[#E3E6ED] text-xs">
              {expenses.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-bold">{ex.title}</p>
                    <p className="text-slate-500">
                      {ex.category} • {ex.istDate} • by {ex.createdBy}
                    </p>
                  </div>
                  <span className="font-extrabold text-red-600">-₹{ex.amount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'staff' && (
        <div className="space-y-4">
          <form onSubmit={addStaffMember} className="flex flex-wrap gap-2 rounded-2xl border border-[#E3E6ED] bg-white p-4">
            <input
              type="text"
              placeholder="Name (e.g. Rahul)"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="flex-1 rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
            />
            <input
              type="tel"
              placeholder="+91XXXXXXXXXX"
              value={staffPhone}
              onChange={(e) => setStaffPhone(e.target.value)}
              className="w-40 rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
            />
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF')}
              className="rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
            >
              <option value="OWNER">OWNER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="MANAGER">MANAGER</option>
              <option value="STAFF">STAFF</option>
            </select>
            <button type="submit" className="rounded-xl bg-[#6E56CF] px-4 py-2 text-xs font-bold text-white">
              Add Number
            </button>
          </form>

          <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold">Authorized Numbers (Login PIN: 1234)</h2>
            <div className="mt-3 divide-y divide-[#E3E6ED] text-xs">
              {staff.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-bold">{s.name}</p>
                    <p className="text-slate-500">{s.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#F4F3FF] px-3 py-1 font-bold text-[#6E56CF]">{s.role}</span>
                    {s.id !== 'st-1' && (
                      <button
                        onClick={() => removeStaffMember(s.id)}
                        className="rounded-lg border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'offers' && (
        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold">Active Offers & Coupons</h2>
          <div className="mt-3 divide-y divide-[#E3E6ED] text-xs">
            {offers.map((o) => (
              <div key={o.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-bold">{o.code}</p>
                  <p className="text-slate-500">{o.title}</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-700">
                  {o.discountPercent}% OFF
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reconciliation' && (
        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm text-xs">
          <h2 className="text-sm font-bold">Daily Cash & UPI Reconciliation</h2>
          <p className="mt-2 text-slate-600">
            All completed Cash & verified UPI UTR transactions are automatically reconciled against daily IST order totals.
          </p>
        </div>
      )}

      {tab === 'audit' && (
        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold">Security Audit Logs</h2>
          <div className="mt-3 divide-y divide-[#E3E6ED] text-xs">
            {auditLogs.map((a) => (
              <div key={a.id} className="py-2.5">
                <p className="font-bold">
                  {a.action} • {a.actor} ({a.role})
                </p>
                <p className="text-slate-500">{a.details}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && settings && (
        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Store Configuration</h2>
            {saved && <span className="text-xs font-semibold text-emerald-600">Saved!</span>}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600">UPI ID</label>
              <input
                type="text"
                value={settings.upiId}
                onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Open Time (IST)</label>
              <input
                type="time"
                value={settings.openTime}
                onChange={(e) => setSettings({ ...settings, openTime: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Close Time (IST)</label>
              <input
                type="time"
                value={settings.closeTime}
                onChange={(e) => setSettings({ ...settings, closeTime: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600">
                WhatsApp Payment QR Image URL (sent to customer on WhatsApp)
              </label>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="https://... or upload QR image file"
                  value={settings.customPaymentQrUrl || ''}
                  onChange={(e) => setSettings({ ...settings, customPaymentQrUrl: e.target.value })}
                  className="flex-1 rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
                />
                <label className="cursor-pointer rounded-xl border border-[#E3E6ED] bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  Choose QR File
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          setSettings({ ...settings, customPaymentQrUrl: reader.result });
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {settings.customPaymentQrUrl && (
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, customPaymentQrUrl: '' })}
                    className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600"
                  >
                    Delete QR
                  </button>
                )}
              </div>
              {settings.customPaymentQrUrl && (
                <img
                  src={settings.customPaymentQrUrl}
                  alt="Payment QR Preview"
                  className="mt-2 h-24 w-24 rounded-lg border border-[#E3E6ED] object-contain"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Owner Alert WhatsApp Number
              </label>
              <input
                type="tel"
                placeholder="+91XXXXXXXXXX"
                value={settings.ownerAlertPhone || ''}
                onChange={(e) => setSettings({ ...settings, ownerAlertPhone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Google Review Link (sent 1 min after bill)
              </label>
              <input
                type="url"
                placeholder="https://g.page/r/chai-sutta-bar/review"
                value={(settings as unknown as { googleReviewUrl?: string }).googleReviewUrl || ''}
                onChange={(e) =>
                  setSettings({ ...settings, googleReviewUrl: e.target.value } as typeof settings)
                }
                className="mt-1 w-full rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Order Alert Group Link
              </label>
              <input
                type="text"
                placeholder="https://chat.whatsapp.com/..."
                value={settings.ownerAlertGroupUrl || ''}
                onChange={(e) => setSettings({ ...settings, ownerAlertGroupUrl: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E3E6ED] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Connected WhatsApp (Auto-Saved)
              </label>
              <input
                type="text"
                readOnly
                value={settings.connectedWhatsappNumber || 'Not linked yet'}
                className="mt-1 w-full rounded-xl border border-[#E3E6ED] bg-slate-50 px-3 py-2 text-xs text-slate-500"
              />
            </div>
          </div>
          <button
            onClick={saveSettings}
            className="mt-4 rounded-xl bg-[#6E56CF] px-4 py-2 text-xs font-bold text-white"
          >
            Save Settings
          </button>
        </div>
      )}
    </div>
  );
}
