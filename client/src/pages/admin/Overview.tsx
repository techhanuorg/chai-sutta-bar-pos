import { useEffect, useState } from 'react';
import { Calendar, IndianRupee, RefreshCw, ClipboardList, MessageSquare } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { AnalyticsSummary, WhatsAppStatus } from '../../types';

export default function Overview() {
  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  );
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [waStatus, setWaStatus] = useState<WhatsAppStatus | null>(null);
  const [refreshingWa, setRefreshingWa] = useState(false);

  const loadData = (targetDate: string) => {
    apiFetch<AnalyticsSummary>(`/api/analytics/summary?date=${targetDate}`)
      .then(setSummary)
      .catch(() => {});
  };

  const loadWa = () => {
    setRefreshingWa(true);
    apiFetch<WhatsAppStatus>('/api/whatsapp/status')
      .then(setWaStatus)
      .catch(() => {})
      .finally(() => setRefreshingWa(false));
  };

  useEffect(() => {
    loadData(date);
  }, [date]);

  useEffect(() => {
    document.title = 'Overview Dashboard — Chai Sutta Bar';
    loadWa();
  }, []);

  const badgeClass = waStatus?.demoMode
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : waStatus?.status === 'CONNECTED'
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : waStatus?.status === 'SCAN_QR'
    ? 'bg-amber-50 text-amber-700 border-amber-200'
    : waStatus?.status === 'RECONNECTING'
    ? 'bg-blue-50 text-blue-700 border-blue-200'
    : 'bg-red-50 text-red-700 border-red-200';

  const badgeText = waStatus?.demoMode
    ? 'Connected (Demo Preview)'
    : waStatus?.status === 'CONNECTED'
    ? 'Connected'
    : waStatus?.status === 'SCAN_QR'
    ? 'Scan QR to Connect'
    : waStatus?.status === 'RECONNECTING'
    ? 'Reconnecting...'
    : 'Disconnected';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#141824]">Overview Dashboard</h1>
          <p className="text-xs text-slate-600">IST (Asia/Kolkata) midnight daily reset</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${badgeClass}`}>
            <MessageSquare className="h-3.5 w-3.5" />
            <span>WhatsApp: {badgeText}</span>
            <button onClick={loadWa} aria-label="Refresh WhatsApp status" title="Refresh status" className="ml-1 hover:opacity-75">
              <RefreshCw className={`h-3.5 w-3.5 ${refreshingWa ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-400 bg-white px-3 py-1.5">
            <Calendar className="h-4 w-4 text-slate-600" />
            <input
              type="date"
              aria-label="Select dashboard date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="text-xs font-semibold text-[#141824] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Today / Yesterday / This Month Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Today (IST)', data: summary?.today },
          { label: 'Yesterday (IST)', data: summary?.yesterday },
          { label: 'This Month', data: summary?.thisMonth },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">{card.label}</p>
            <p className="mt-2 text-2xl font-extrabold text-[#141824]">
              ₹{card.data?.totalSales ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {card.data?.orderCount ?? 0} orders • Cash ₹{card.data?.cashSales ?? 0} • UPI ₹
              {card.data?.upiSales ?? 0}
            </p>
          </div>
        ))}
      </div>

      {/* Selected Date Breakdown */}
      <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-[#141824]">
          Selected Date Breakdown ({date.split('-').reverse().join('-')})
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div className="rounded-xl bg-[#F5F7FA] p-4">
            <p className="text-xs text-slate-600">Total Revenue</p>
            <p className="mt-1 flex items-center text-lg font-extrabold">
              <IndianRupee className="h-4 w-4" />
              {summary?.selected.totalSales ?? 0}
            </p>
          </div>
          <div className="rounded-xl bg-[#F5F7FA] p-4">
            <p className="text-xs text-slate-600">Orders</p>
            <p className="mt-1 flex items-center gap-1.5 text-lg font-extrabold">
              <ClipboardList className="h-4 w-4 text-[#9A4E15]" />
              {summary?.selected.orderCount ?? 0}
            </p>
          </div>
          <div className="rounded-xl bg-[#F5F7FA] p-4">
            <p className="text-xs text-slate-600">Cash / UPI Split</p>
            <p className="mt-1 text-sm font-bold">
              ₹{summary?.selected.cashSales ?? 0} / ₹{summary?.selected.upiSales ?? 0}
            </p>
          </div>
          <div className="rounded-xl bg-[#F5F7FA] p-4">
            <p className="text-xs text-slate-600">Bookings</p>
            <p className="mt-1 text-lg font-extrabold">{summary?.selected.bookingsCount ?? 0}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
