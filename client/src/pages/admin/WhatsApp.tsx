import { useEffect, useState } from 'react';
import { MessageSquare, RefreshCw, LogOut, CheckCircle2, QrCode, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { WhatsAppStatus } from '../../types';

export default function WhatsApp() {
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [loading, setLoading] = useState(false);

  const loadStatus = () => {
    apiFetch<WhatsAppStatus>('/api/whatsapp/status')
      .then(setStatus)
      .catch(() => {
        setStatus({
          status: 'DISCONNECTED',
          demoMode: false,
          qrDataUrl: null,
          phoneNumber: null,
          lastUpdated: new Date().toISOString(),
          message: 'WhatsApp connection interrupted. Please refresh the QR or reconnect.',
        });
      });
  };

  useEffect(() => {
    loadStatus();
  }, []);

  useEffect(() => {
    if (
      status?.status === 'RECONNECTING' ||
      status?.status === 'SCAN_QR' ||
      status?.status === ('Reconnecting...' as string) ||
      status?.status === ('Scan QR to Connect' as string)
    ) {
      const t = setInterval(loadStatus, 2500);
      return () => clearInterval(t);
    }
  }, [status?.status]);

  const handleReconnect = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<WhatsAppStatus>('/api/whatsapp/reconnect', { method: 'POST' });
      setStatus(res);
    } catch {
      loadStatus();
    } finally {
      setLoading(false);
    }
  };

  const handleConnectOwnNumber = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<WhatsAppStatus>('/api/whatsapp/connect-qr', { method: 'POST' });
      setStatus(res);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<WhatsAppStatus>('/api/whatsapp/logout', { method: 'POST' });
      setStatus(res);
    } finally {
      setLoading(false);
    }
  };

  const badge = (() => {
    if (!status) return { text: 'Reconnecting...', cls: 'bg-blue-50 text-blue-700 border-blue-200' };
    if (status.demoMode) return { text: 'Connected (Demo Preview)', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    switch (status.status) {
      case 'CONNECTED':
        return { text: 'Connected', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'SCAN_QR':
        return { text: 'Scan QR to Connect', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'RECONNECTING':
        return { text: 'Reconnecting...', cls: 'bg-blue-50 text-blue-700 border-blue-200' };
      default:
        return { text: 'Disconnected', cls: 'bg-red-50 text-red-700 border-red-200' };
    }
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#141824]">WhatsApp Automation & Alerts</h1>
          <p className="text-xs text-slate-500">
            Automated order alerts, UPI payment links, and nightly sales summaries
          </p>
        </div>

        <span className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold ${badge.cls}`}>
          <MessageSquare className="h-3.5 w-3.5" />
          {badge.text}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#141824]">Link Your WhatsApp</h2>
          <p className="mt-1 text-xs text-slate-500">
            Scan QR with WhatsApp -&gt; Linked Devices
          </p>

          <div className="my-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E3E6ED] bg-[#F5F7FA] p-8 text-center">
            {status?.status === 'CONNECTED' ? (
              <>
                <CheckCircle2 className="h-12 w-12 text-emerald-600" />
                <p className="mt-3 text-sm font-bold text-[#141824]">{badge.text}</p>
                {status.phoneNumber && (
                  <p className="mt-1 text-xs text-slate-500">Linked Number: {status.phoneNumber}</p>
                )}
              </>
            ) : status?.qrDataUrl ? (
              <img src={status.qrDataUrl} alt="Link Your WhatsApp QR" className="h-48 w-48 rounded-xl" />
            ) : (
              <>
                <QrCode className="h-12 w-12 text-slate-400" />
                <p className="mt-3 text-xs font-medium text-slate-600">
                  {status?.message || 'WhatsApp connection interrupted. Please refresh the QR or reconnect.'}
                </p>
              </>
            )}
          </div>

          {status?.status === 'DISCONNECTED' && (
            <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>WhatsApp connection interrupted. Please refresh the QR or reconnect.</span>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              disabled={loading}
              onClick={handleConnectOwnNumber}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#9A4E15] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#7D3E10] disabled:opacity-50"
            >
              <QrCode className="h-4 w-4 shrink-0" />
              Connect My Number (Scan QR)
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                disabled={loading}
                onClick={handleReconnect}
                className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#6E56CF] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#5B42C1] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
                Refresh QR
              </button>
              <button
                disabled={loading}
                onClick={handleDisconnect}
                className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#E3E6ED] px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" /> Disconnect
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E3E6ED] bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#141824]">Active Automation Flows</h2>
          <ul className="mt-4 space-y-3 text-xs text-slate-600">
            <li className="rounded-xl bg-[#F5F7FA] p-3">
              <span className="font-bold text-[#141824]">1. Instant Owner Order Alerts:</span>{' '}
              Sends token number, table, and item summary on every new order.
            </li>
            <li className="rounded-xl bg-[#F5F7FA] p-3">
              <span className="font-bold text-[#141824]">2. Customer UPI Payment Links:</span>{' '}
              Automatically dispatches UPI QR/payment link for `/menu` and WhatsApp orders.
            </li>
            <li className="rounded-xl bg-[#F5F7FA] p-3">
              <span className="font-bold text-[#141824]">3. Nightly Sales Summary:</span>{' '}
              Dispatched to owner 5 minutes after closing time in IST.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
