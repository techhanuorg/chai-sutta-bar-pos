import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Flame, Utensils } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Order } from '../types';

export default function TrackOrder() {
  const { orderId } = useParams();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!orderId) return;
    const load = () => apiFetch<Order>(`/api/orders/${orderId}`).then(setOrder).catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [orderId]);

  if (!order) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading order status...</div>;
  }

  const steps = ['PLACED', 'PREPARING', 'READY', 'COMPLETED'];
  const currentIdx = Math.max(0, steps.indexOf(order.status === 'CONFIRMED' ? 'PLACED' : order.status));

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E3E6ED] bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-[#F9EDE0] px-3 py-1 text-xs font-bold text-[#A5571E]">
            Token #{order.tokenNumber}
          </span>
          <span className="text-xs font-semibold text-slate-500">{order.tableNumber}</span>
        </div>

        <h1 className="mt-3 text-xl font-extrabold text-[#141824]">
          {order.status === 'SCHEDULED'
            ? 'Order Scheduled for Next Opening'
            : `Order ${order.status}`}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {order.customerName} • Payment: {order.paymentStatus}
        </p>

        <div className="mt-6 grid grid-cols-4 gap-2 text-center">
          {[
            { label: 'Placed', icon: Clock },
            { label: 'Preparing', icon: Flame },
            { label: 'Ready', icon: Utensils },
            { label: 'Served', icon: CheckCircle2 },
          ].map((s, idx) => {
            const Icon = s.icon;
            const active = idx <= currentIdx;
            return (
              <div key={s.label} className="flex flex-col items-center">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${
                    active ? 'bg-[#6E56CF] text-white' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="mt-1.5 text-[11px] font-semibold text-slate-600">{s.label}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-6 space-y-2 border-t border-[#E3E6ED] pt-4 text-sm">
          {order.items.map((i) => (
            <div key={i.menuId} className="flex justify-between">
              <span>
                {i.name} × {i.qty}
              </span>
              <span className="font-semibold">₹{i.price * i.qty}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-[#E3E6ED] pt-2 font-bold">
            <span>Total</span>
            <span>₹{order.total}</span>
          </div>
        </div>

        <Link
          to="/menu"
          className="mt-6 block w-full rounded-xl border border-[#E3E6ED] py-2.5 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Order More Items
        </Link>
      </div>
    </div>
  );
}
