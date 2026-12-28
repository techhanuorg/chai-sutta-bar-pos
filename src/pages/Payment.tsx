import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Order, PublicSettings } from '../types';

export default function Payment() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [utr, setUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return;
    apiFetch<Order>(`/api/orders/${orderId}`).then(setOrder).catch(() => {});
    apiFetch<PublicSettings>('/api/settings/public').then(setSettings).catch(() => {});
  }, [orderId]);

  if (!order || !settings) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading payment details...</div>;
  }

  const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(
    settings.upiName
  )}&am=${order.total}&cu=INR&tn=${encodeURIComponent(`CSB Order #${order.tokenNumber}`)}`;

  const handleSubmitUtr = async () => {
    setError('');
    if (utr.trim().length < 8) {
      setError('Please enter a valid 12-digit UPI UTR / Reference number.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(`/api/orders/${order.id}/payment`, {
        method: 'POST',
        body: JSON.stringify({ utrNumber: utr.trim(), method: 'UPI' }),
      });
      navigate(`/track/${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit UTR');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E3E6ED] bg-white p-6 text-center shadow-sm">
        <span className="inline-block rounded-full bg-[#F9EDE0] px-3 py-1 text-xs font-bold text-[#A5571E]">
          Token #{order.tokenNumber}
        </span>
        <h1 className="mt-2 text-xl font-extrabold text-[#141824]">Pay ₹{order.total} via UPI</h1>
        <p className="mt-1 text-xs text-slate-500">
          Scan using GPay, PhonePe, Paytm, or any UPI app
        </p>

        <div className="my-5 inline-flex rounded-2xl border border-[#E3E6ED] bg-white p-4">
          <QRCodeSVG value={upiUri} size={180} />
        </div>

        <p className="text-xs font-medium text-slate-600">UPI ID: {settings.upiId}</p>

        <div className="mt-3 flex justify-center gap-2">
          <a
            href={upiUri}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white"
          >
            Open GPay / UPI
          </a>
          <a
            href={upiUri}
            className="rounded-lg bg-purple-700 px-3 py-1.5 text-xs font-bold text-white"
          >
            PhonePe
          </a>
          <a
            href={upiUri}
            className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-white"
          >
            Paytm
          </a>
        </div>

        <div className="mt-5 space-y-3 text-left">
          <label className="block text-xs font-semibold text-slate-700">
            Enter 12-digit UPI UTR / Reference Number
          </label>
          <input
            type="text"
            value={utr}
            onChange={(e) => setUtr(e.target.value)}
            placeholder="e.g. 431928374651"
            className="w-full rounded-xl border border-[#E3E6ED] px-3.5 py-2.5 text-sm"
          />
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          <button
            disabled={submitting}
            onClick={handleSubmitUtr}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6E56CF] py-3 text-sm font-bold text-white hover:bg-[#5B42C1]"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? 'Verifying...' : 'I Have Paid • Track Order'}
          </button>
        </div>
      </div>
    </div>
  );
}
