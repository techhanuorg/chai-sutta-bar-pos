import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, Plus, Minus } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Booking, TableInfo } from '../../types';

export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const loadAll = () => {
    apiFetch<Booking[]>('/api/bookings').then(setBookings).catch(() => {});
    apiFetch<TableInfo[]>('/api/tables').then(setTables).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateTableCount = async (newCount: number) => {
    if (newCount < 1 || newCount > 30) return;
    const updated = await apiFetch<TableInfo[]>('/api/tables/count', {
      method: 'POST',
      body: JSON.stringify({ count: newCount }),
    });
    setTables(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">Bookings & Table QR Codes</h1>
        <div className="no-print flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-[#E3E6ED] bg-white px-3 py-1.5 text-xs font-bold">
            <span>Tables: {tables.length}</span>
            <button
              onClick={() => updateTableCount(tables.length - 1)}
              className="rounded bg-slate-100 p-1 hover:bg-slate-200"
              title="Remove table"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => updateTableCount(tables.length + 1)}
              className="rounded bg-slate-100 p-1 hover:bg-slate-200"
              title="Add table"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6E56CF] px-4 py-2 text-xs font-bold text-white"
          >
            <Printer className="h-4 w-4" /> Print All {tables.length} QRs
          </button>
        </div>
      </div>

      {/* Dynamic Table QR Codes */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {tables.map((t, idx) => {
          const num = idx + 1;
          return (
            <div
              key={t.id}
              className="flex flex-col items-center rounded-2xl border border-[#E3E6ED] bg-white p-4 text-center shadow-sm"
            >
              <span className="text-xs font-extrabold text-[#C26D2D]">CHAI SUTTA BAR</span>
              <span className="mb-2 text-sm font-bold">{t.label}</span>
              <QRCodeSVG value={`${origin}/menu?table=${num}`} size={100} />
              <span className="mt-2 text-[10px] text-slate-500">Scan to Order</span>
            </div>
          );
        })}
      </div>

      {/* Bookings List */}
      <div className="no-print rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold">Upcoming Table Bookings & Pre-Orders</h2>
        <div className="mt-3 divide-y divide-[#E3E6ED]">
          {bookings.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
              <div>
                <p className="font-bold text-[#141824]">
                  {b.customerName} ({b.customerPhone})
                </p>
                <p className="text-slate-500">
                  {b.type === 'TABLE' ? `Table ${b.tableNumber} • ${b.guests} Guests` : 'Takeaway Pre-Order'} •{' '}
                  {b.bookingTime}
                </p>
                {b.notes && <p className="text-slate-400">{b.notes}</p>}
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
                {b.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
