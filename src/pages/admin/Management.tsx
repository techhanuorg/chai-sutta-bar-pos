import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MenuItem, PublicSettings } from '../../types';

export default function Management() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [saved, setSaved] = useState(false);

  const load = () => {
    apiFetch<MenuItem[]>('/api/menu').then(setMenu).catch(() => {});
    apiFetch<PublicSettings>('/api/settings/public').then(setSettings).catch(() => {});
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

  const saveSettings = async () => {
    if (!settings) return;
    await apiFetch('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        upiId: settings.upiId,
        openTime: settings.openTime,
        closeTime: settings.closeTime,
      }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-extrabold">Menu & Store Settings</h1>

      {/* Store Settings */}
      {settings && (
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
          </div>
          <button
            onClick={saveSettings}
            className="mt-4 rounded-xl bg-[#6E56CF] px-4 py-2 text-xs font-bold text-white"
          >
            Save Settings
          </button>
        </div>
      )}

      {/* Menu Out-of-Stock Toggle */}
      <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold">Menu Availability (Out-of-Stock Toggle)</h2>
        <div className="mt-3 divide-y divide-[#E3E6ED]">
          {menu.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-2.5 text-xs">
              <div>
                <p className="font-bold">{m.name}</p>
                <p className="text-slate-500">
                  {m.category} • ₹{m.price}
                </p>
              </div>
              <button
                onClick={() => toggleAvailability(m)}
                className={`rounded-full px-3 py-1 font-bold ${
                  m.available
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {m.available ? 'In Stock' : 'Out of Stock'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
