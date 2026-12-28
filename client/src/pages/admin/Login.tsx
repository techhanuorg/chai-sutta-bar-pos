import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../api/client';
import { PublicSettings } from '../../types';

export default function AdminLogin() {
  const { user, login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('+919876543210');
  const [pin, setPin] = useState('1234');
  const [demoMode, setDemoMode] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate('/admin');
  }, [user, navigate]);

  useEffect(() => {
    apiFetch<PublicSettings>('/api/settings/public')
      .then((s) => setDemoMode(s.demoMode))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(phone, pin);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setLoading(true);
    try {
      await demoLogin();
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E3E6ED] bg-white p-7 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C26D2D] text-white font-bold">
            CSB
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-[#141824]">Chai Sutta Bar Admin</h1>
            <p className="text-xs text-slate-500">POS • KDS • WhatsApp Automation</p>
          </div>
        </div>

        {demoMode && (
          <button
            type="button"
            disabled={loading}
            onClick={handleDemo}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#6E56CF] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#5B42C1] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            Enter Demo as Owner
          </button>
        )}

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-[#E3E6ED]" />
          <span>or sign in with staff credentials</span>
          <div className="h-px flex-1 bg-[#E3E6ED]" />
        </div>

        <form onSubmit={handleLogin} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Staff Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E3E6ED] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">4-Digit PIN</label>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E3E6ED] px-3.5 py-2.5 text-sm"
            />
          </div>
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E3E6ED] bg-white py-2.5 text-sm font-semibold text-[#141824] hover:bg-slate-50"
          >
            <ShieldCheck className="h-4 w-4 text-[#C26D2D]" />
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}
