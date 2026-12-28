import { Link } from 'react-router-dom';
import { Coffee, QrCode, ShieldCheck, Sparkles, UtensilsCrossed } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#141824]">
      <header className="sticky top-0 z-30 border-b border-[#E3E6ED] bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C26D2D] text-white font-bold">
              CSB
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">Chai Sutta Bar</h1>
              <p className="text-xs text-slate-500">Kulhad Chai • Cafe POS • Live Demo</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/menu"
              className="rounded-lg border border-[#E3E6ED] bg-white px-3.5 py-2 text-sm font-medium text-[#141824] hover:bg-slate-50"
            >
              Order Menu
            </Link>
            <Link
              to="/admin/login"
              className="rounded-lg bg-[#6E56CF] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#5B42C1]"
            >
              Admin Demo
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F9EDE0] px-3 py-1 text-xs font-semibold text-[#A5571E]">
              <Sparkles className="h-3.5 w-3.5" /> Live Interactive Demo
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#141824] sm:text-4xl">
              Authentic Kulhad Chai, <br />
              <span className="text-[#C26D2D]">Powered by Smart POS & KDS.</span>
            </h2>
            <p className="mt-4 text-base text-slate-600">
              Explore the complete Chai Sutta Bar digital ecosystem: scan-and-order Table QR Menu,
              Dynamic UPI Payments, Live Token Tracking, Counter POS Billing, Kitchen Display System,
              and WhatsApp Automation.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/menu?table=1"
                className="inline-flex items-center gap-2 rounded-xl bg-[#C26D2D] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#A5571E]"
              >
                <UtensilsCrossed className="h-4 w-4" /> Open Table 1 QR Menu
              </Link>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E3E6ED] bg-white px-5 py-3 text-sm font-semibold text-[#141824] hover:bg-slate-50"
              >
                <ShieldCheck className="h-4 w-4 text-[#6E56CF]" /> Enter Admin & POS Demo
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
              <Coffee className="h-7 w-7 text-[#C26D2D]" />
              <h3 className="mt-3 font-bold text-[#141824]">23+ CSB Menu Items</h3>
              <p className="mt-1 text-sm text-slate-500">
                Chocolate Chai, Adrak Chai, Cheese Maggi, Squad Kulhad Pack & more.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3E6ED] bg-white p-5 shadow-sm">
              <QrCode className="h-7 w-7 text-[#6E56CF]" />
              <h3 className="mt-3 font-bold text-[#141824]">Table QR & UPI</h3>
              <p className="mt-1 text-sm text-slate-500">
                Auto-detected table numbers, dynamic UPI QR, and live token tracking.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
