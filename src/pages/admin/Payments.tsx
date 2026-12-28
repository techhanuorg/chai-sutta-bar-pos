import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, RotateCcw } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { PaymentRecord } from '../../types';

export default function Payments() {
  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  );
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  const load = (d: string) => {
    apiFetch<PaymentRecord[]>(`/api/payments?date=${d}`).then(setPayments).catch(() => {});
  };

  useEffect(() => {
    load(date);
  }, [date]);

  const updateStatus = async (id: string, status: 'PAID' | 'REFUNDED') => {
    await apiFetch(`/api/payments/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load(date);
  };

  const pendingUtrs = payments.filter((p) => p.status === 'UTR_SUBMITTED');
  const completed = payments.filter((p) => p.status !== 'UTR_SUBMITTED');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">Payments & UTR Verification</h1>
        <div className="flex items-center gap-2 rounded-xl border border-[#E3E6ED] bg-white px-3 py-1.5">
          <Calendar className="h-4 w-4 text-slate-400" />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="text-xs font-semibold focus:outline-none"
          />
        </div>
      </div>

      {/* Pending UPI UTR Queue (Always Visible) */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5">
        <h2 className="text-sm font-bold text-amber-900">
          Pending UPI UTR Verification ({pendingUtrs.length})
        </h2>
        <div className="mt-3 space-y-2">
          {pendingUtrs.length === 0 ? (
            <p className="text-xs text-amber-700">No pending UTRs to verify.</p>
          ) : (
            pendingUtrs.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white p-3 text-xs"
              >
                <div>
                  <p className="font-bold">
                    Token #{p.tokenNumber} • ₹{p.amount} • UTR: {p.utrNumber}
                  </p>
                  <p className="text-slate-500">
                    {p.customerName} ({p.customerPhone})
                  </p>
                </div>
                <button
                  onClick={() => updateStatus(p.id, 'PAID')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verify & Mark Paid
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Completed Ledger */}
      <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold">Completed Ledger ({date})</h2>
        <div className="mt-3 divide-y divide-[#E3E6ED]">
          {completed.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-3 text-xs">
              <div>
                <p className="font-bold">
                  Token #{p.tokenNumber} • ₹{p.amount} ({p.method})
                </p>
                <p className="text-slate-500">{p.customerName}</p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    p.status === 'PAID'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {p.status}
                </span>
                {p.status === 'PAID' && (
                  <button
                    onClick={() => updateStatus(p.id, 'REFUNDED')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E3E6ED] px-2 py-1 text-[11px] font-semibold text-slate-600"
                  >
                    <RotateCcw className="h-3 w-3" /> Refund
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
