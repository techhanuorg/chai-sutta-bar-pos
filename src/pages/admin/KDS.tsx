import { useEffect, useState } from 'react';
import { Volume2, VolumeX, Columns, CheckSquare, Square } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Order, OrderStatus } from '../../types';

const LANES: { key: OrderStatus[]; label: string; color: string }[] = [
  { key: ['PLACED', 'CONFIRMED'], label: 'PLACED / CONFIRMED', color: 'border-blue-400 bg-blue-50/40' },
  { key: ['PREPARING'], label: 'PREPARING', color: 'border-amber-400 bg-amber-50/40' },
  { key: ['READY'], label: 'READY FOR SERVING', color: 'border-emerald-400 bg-emerald-50/40' },
];

export default function KDS() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [wideTickets, setWideTickets] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [mobileLane, setMobileLane] = useState(0);

  const getSlaColor = (createdAt: string) => {
    const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
    if (mins >= 10) return 'bg-red-100 text-red-700';
    if (mins >= 5) return 'bg-amber-100 text-amber-700';
    return 'bg-emerald-100 text-emerald-700';
  };

  const getSlaMins = (createdAt: string) =>
    Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));

  const loadOrders = () => {
    apiFetch<Order[]>('/api/orders').then(setOrders).catch(() => {});
  };

  useEffect(() => {
    loadOrders();
    const t = setInterval(loadOrders, 6000);
    return () => clearInterval(t);
  }, []);

  const playBeep = () => {
    if (!soundEnabled) return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch {
      // ignore audio context errors
    }
  };

  const moveOrder = async (id: string, status: OrderStatus) => {
    await apiFetch(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    playBeep();
    loadOrders();
  };

  const toggleItemPrepared = async (order: Order, menuId: string) => {
    const updatedItems = order.items.map((i) =>
      i.menuId === menuId ? { ...i, prepared: !i.prepared } : i
    );
    await apiFetch(`/api/orders/${order.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ items: updatedItems }),
    });
    loadOrders();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">Kitchen Display System (KDS)</h1>
          <p className="text-xs text-slate-500">Live 3-lane kitchen ticket board</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setWideTickets(!wideTickets)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              wideTickets ? 'border-[#6E56CF] bg-[#F4F3FF] text-[#6E56CF]' : 'border-[#E3E6ED] bg-white'
            }`}
          >
            <Columns className="h-3.5 w-3.5" /> Wide Tickets
          </button>
          <button
            onClick={() => {
              setSoundEnabled(!soundEnabled);
              if (!soundEnabled) playBeep();
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              soundEnabled
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-[#E3E6ED] bg-white text-slate-600'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {soundEnabled ? 'Sound Alerts On' : 'Enable Sound Alerts'}
          </button>
        </div>
      </div>

      {/* Mobile Lane Tabs */}
      <div className="flex gap-2 lg:hidden">
        {LANES.map((lane, idx) => (
          <button
            key={lane.label}
            onClick={() => setMobileLane(idx)}
            className={`flex-1 rounded-xl py-2 text-[11px] font-bold ${
              mobileLane === idx ? 'bg-[#141824] text-white' : 'border border-[#E3E6ED] bg-white'
            }`}
          >
            {lane.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {LANES.map((lane, idx) => {
          const laneOrders = orders.filter((o) => lane.key.includes(o.status));
          return (
            <div
              key={lane.label}
              className={`min-h-[65vh] rounded-2xl border-t-4 border border-[#E3E6ED] p-3 ${lane.color} ${
                mobileLane !== idx ? 'hidden lg:block' : 'block'
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-extrabold tracking-wide text-slate-700">{lane.label}</h2>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold">
                  {laneOrders.length}
                </span>
              </div>

              <div className={`grid gap-3 ${wideTickets ? 'grid-cols-1' : 'grid-cols-1'}`}>
                {laneOrders.map((order) => (
                  <div key={order.id} className="rounded-xl border border-[#E3E6ED] bg-white p-3.5 shadow-sm">
                    <div className="flex items-center justify-between border-b border-[#E3E6ED] pb-2">
                      <span className="text-sm font-extrabold text-[#141824]">
                        #{order.tokenNumber} • {order.tableNumber}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getSlaColor(order.createdAt)}`}>
                        {getSlaMins(order.createdAt)}m
                      </span>
                    </div>

                    <div className="mt-2.5 space-y-1.5">
                      {order.items.map((item) => (
                        <button
                          key={item.menuId}
                          onClick={() => toggleItemPrepared(order, item.menuId)}
                          className="flex w-full items-center justify-between text-left text-xs"
                        >
                          <span className={`flex items-center gap-1.5 ${item.prepared ? 'line-through text-slate-400' : 'font-medium'}`}>
                            {item.prepared ? (
                              <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Square className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            {item.name}
                          </span>
                          <span className="font-bold">×{item.qty}</span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 flex gap-2 border-t border-[#E3E6ED] pt-2.5">
                      {idx === 0 && (
                        <button
                          onClick={() => moveOrder(order.id, 'PREPARING')}
                          className="w-full rounded-lg bg-amber-500 py-1.5 text-xs font-bold text-white"
                        >
                          Start Preparing →
                        </button>
                      )}
                      {idx === 1 && (
                        <button
                          onClick={() => moveOrder(order.id, 'READY')}
                          className="w-full rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white"
                        >
                          Mark Ready →
                        </button>
                      )}
                      {idx === 2 && (
                        <button
                          onClick={() => moveOrder(order.id, 'COMPLETED')}
                          className="w-full rounded-lg bg-[#141824] py-1.5 text-xs font-bold text-white"
                        >
                          Complete & Serve
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
