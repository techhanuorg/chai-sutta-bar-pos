import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calculator,
  ChefHat,
  ClipboardList,
  CalendarClock,
  CreditCard,
  MessageSquare,
  Settings,
  LogOut,
  Menu as MenuIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/admin/pos', label: 'POS Billing', icon: Calculator },
  { to: '/admin/kds', label: 'Kitchen (KDS)', icon: ChefHat },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/bookings', label: 'Bookings & QRs', icon: CalendarClock },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/whatsapp', label: 'WhatsApp Alerts', icon: MessageSquare },
  { to: '/admin/management', label: 'Menu & Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#141824] lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#141824] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>
      {/* Mobile Header */}
      <div className="no-print flex items-center justify-between border-b border-[#E3E6ED] bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C26D2D] text-xs font-bold text-white">
            CSB
          </span>
          <span className="text-sm font-bold">Chai Sutta Bar</span>
        </div>
        <button onClick={() => setMobileOpen(!mobileOpen)} className="rounded-lg p-1.5 hover:bg-slate-100">
          {mobileOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 border-r border-[#E3E6ED] bg-white transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col justify-between p-4">
          <div>
            <div className="hidden items-center gap-2.5 px-2 py-2 lg:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9A4E15] font-bold text-white">
                CSB
              </div>
              <div>
                <h2 className="text-sm font-extrabold leading-tight">Chai Sutta Bar</h2>
                <p className="text-xs text-slate-600">{user.role} • Live</p>
              </div>
            </div>

            <nav className="mt-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.exact
                  ? location.pathname === item.to
                  : location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? 'bg-[#F4F3FF] font-semibold text-[#6E56CF]'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-[#141824]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-[#E3E6ED] pt-3">
            <div className="mb-2 px-3">
              <p className="text-xs font-bold text-[#141824]">{user.name}</p>
              <p className="text-[11px] text-slate-500">{user.role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main id="main-content" className="flex-1 p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
