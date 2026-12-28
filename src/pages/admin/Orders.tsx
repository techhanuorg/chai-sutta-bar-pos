import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Printer } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Order } from '../../types';
import ThermalReceiptModal from '../../components/ThermalReceiptModal';

export default function Orders() {
  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const load = (d: string) => {
    apiFetch<Order[]>(`/api/orders?date=${d}`).then(setOrders).catch(() => {});
  };

  useEffect(() => {
    load(date);
  }, [date]);

  const markCompleted = async (id: string) => {
    await apiFetch(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    load(date);
  };

  const printBill = (order: Order) => {
    const win = window.open('', '_blank', 'width=320,height=600');
    if (!win) return;
    const rows = order.items
      .map((i) => `<tr><td>${i.name} x${i.qty}</td><td style="text-align:right">₹${i.price * i.qty}</td></tr>`)
      .join('');
    win.document.write(`
      <html><body style="font-family:monospace;width:58mm;font-size:12px;padding:8px;">
        <h3 style="text-align:center;margin:0;">CHAI SUTTA BAR</h3>
        <p style="text-align:center;margin:2px 0;">Token #${order.tokenNumber} • ${order.tableNumber}</p>
        <hr/><table style="width:100%;">${rows}</table><hr/>
        <p style="text-align:right;font-weight:bold;">TOTAL: ₹${order.total}</p>
        <p style="text-align:center;">${order.paymentMethod} • ${order.paymentStatus}</p>
        <script>window.print();</script>
      </body></html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">Orders ({date})</h1>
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

      <div className="overflow-x-auto rounded-2xl border border-[#E3E6ED] bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E3E6ED] bg-[#F5F7FA] text-slate-600">
            <tr>
              <th className="p-3.5">Token</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Table</th>
              <th className="p-3.5">Total</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E6ED]">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="p-3.5 font-extrabold">#{o.tokenNumber}</td>
                <td className="p-3.5">
                  <p className="font-semibold">{o.customerName}</p>
                  <p className="text-[11px] text-slate-500">{o.customerPhone}</p>
                </td>
                <td className="p-3.5 font-semibold">{o.tableNumber}</td>
                <td className="p-3.5 font-bold">₹{o.total}</td>
                <td className="p-3.5">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold">
                    {o.status}
                  </span>
                </td>
                <td className="p-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${
                      o.paymentStatus === 'PAID'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {o.paymentMethod} • {o.paymentStatus}
                  </span>
                </td>
                <td className="p-3.5 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      onClick={() => setReceiptOrder(o)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E3E6ED] px-2.5 py-1 font-semibold hover:bg-slate-100"
                    >
                      <Printer className="h-3.5 w-3.5" /> Print Bill
                    </button>
                    {o.status !== 'COMPLETED' && (
                      <button
                        onClick={() => markCompleted(o.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {receiptOrder && (
        <ThermalReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
      )}
    </div>
  );
}
