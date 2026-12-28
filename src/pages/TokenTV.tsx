import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

interface TokenEntry {
  tokenNumber: number;
  tableNumber: string;
}

export default function TokenTV() {
  const [data, setData] = useState<{ ready: TokenEntry[]; preparing: TokenEntry[] }>({
    ready: [],
    preparing: [],
  });

  useEffect(() => {
    const load = () => apiFetch<{ ready: TokenEntry[]; preparing: TokenEntry[] }>('/api/tv/tokens').then(setData).catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-screen bg-[#141824] p-6 text-white">
      <header className="mb-8 flex items-center justify-between border-b border-slate-700 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#F9EDE0]">
          CHAI SUTTA BAR • LIVE TOKEN DISPLAY
        </h1>
        <span className="rounded-full bg-emerald-500/20 px-4 py-1.5 text-sm font-bold text-emerald-400">
          LIVE
        </span>
      </header>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="rounded-3xl border border-emerald-500/30 bg-emerald-950/30 p-6">
          <h2 className="text-xl font-extrabold text-emerald-400">NOW SERVING (READY)</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {data.ready.length === 0 ? (
              <p className="col-span-full text-sm text-slate-400">No tokens ready right now.</p>
            ) : (
              data.ready.map((t) => (
                <div
                  key={t.tokenNumber}
                  className="rounded-2xl bg-emerald-600 p-5 text-center shadow-lg"
                >
                  <p className="text-4xl font-black">#{t.tokenNumber}</p>
                  <p className="mt-1 text-xs font-bold uppercase text-emerald-100">{t.tableNumber}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-amber-500/30 bg-amber-950/20 p-6">
          <h2 className="text-xl font-extrabold text-amber-400">PREPARING IN KITCHEN</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {data.preparing.length === 0 ? (
              <p className="col-span-full text-sm text-slate-400">Kitchen is clear.</p>
            ) : (
              data.preparing.map((t) => (
                <div
                  key={t.tokenNumber}
                  className="rounded-2xl border border-amber-500/40 bg-slate-900 p-5 text-center"
                >
                  <p className="text-3xl font-extrabold text-amber-300">#{t.tokenNumber}</p>
                  <p className="mt-1 text-xs font-semibold text-slate-400">{t.tableNumber}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
