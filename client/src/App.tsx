import React, { Component, Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

const Home = lazy(() => import('./pages/Home'));
const Menu = lazy(() => import('./pages/Menu'));
const Payment = lazy(() => import('./pages/Payment'));
const TrackOrder = lazy(() => import('./pages/TrackOrder'));
const TokenTV = lazy(() => import('./pages/TokenTV'));
const Songs = lazy(() => import('./pages/Songs'));
const AdminLogin = lazy(() => import('./pages/admin/Login'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Overview = lazy(() => import('./pages/admin/Overview'));
const POS = lazy(() => import('./pages/admin/POS'));
const KDS = lazy(() => import('./pages/admin/KDS'));
const Orders = lazy(() => import('./pages/admin/Orders'));
const Bookings = lazy(() => import('./pages/admin/Bookings'));
const Payments = lazy(() => import('./pages/admin/Payments'));
const WhatsApp = lazy(() => import('./pages/admin/WhatsApp'));
const Management = lazy(() => import('./pages/admin/Management'));

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FA] p-6 text-center">
          <h1 className="text-lg font-extrabold text-[#141824]">Something went wrong</h1>
          <p className="mt-1 text-xs text-slate-500">Please retry loading the page.</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl bg-[#6E56CF] px-4 py-2 text-xs font-bold text-white"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Suspense
              fallback={
                <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
                  Loading Chai Sutta Bar...
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/menu" element={<Menu />} />
          <Route path="/order" element={<Menu />} />
                <Route path="/payment/:orderId" element={<Payment />} />
                <Route path="/track/:orderId" element={<TrackOrder />} />
                <Route path="/tv" element={<TokenTV />} />
                <Route path="/songs" element={<Songs />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Overview />} />
                  <Route path="pos" element={<POS />} />
                  <Route path="kds" element={<KDS />} />
                  <Route path="orders" element={<Orders />} />
                  <Route path="bookings" element={<Bookings />} />
                  <Route path="payments" element={<Payments />} />
                  <Route path="whatsapp" element={<WhatsApp />} />
                  <Route path="management" element={<Management />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
