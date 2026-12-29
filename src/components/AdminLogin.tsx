import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { ensureAdminCreds, verifyAdminLogin } from '../utils/adminAuth';

interface AdminLoginProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onSuccess, onCancel }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void ensureAdminCreds();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await verifyAdminLogin(username, password);
      if (res.ok) {
        onSuccess();
      } else {
        setError(res.error ?? 'Login failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 sm:py-12">
      <div className="surface-card rounded-2xl overflow-hidden shadow-sm">
        <div className="bg-[#081B2E] text-white px-6 py-6 text-center">
          <div className="w-12 h-12 rounded-full bg-[#D49E2A]/20 border border-[#D49E2A]/60 flex items-center justify-center mx-auto mb-3">
            <Lock className="w-5 h-5 text-[#F7DC88]" />
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-wide">Admin Sign In</h1>
          <p className="text-xs text-slate-300 mt-1">
            Protected access for live scoring, team names, logos &amp; match scheduling
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[#B82A25] dark:text-red-300 text-xs font-semibold">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="admin-user" className="block text-xs font-bold text-ink-secondary mb-1.5">
              Username
            </label>
            <input
              id="admin-user"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#D49E2A]"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="block text-xs font-bold text-ink-secondary mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="admin-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#D49E2A]"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-[#081B2E] hover:bg-[#163A5F] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Checking...' : 'Sign In to Admin'}
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
          >
            ← Back to Live Scores
          </button>

          <div className="pt-3 border-t border-[var(--border-subtle)] text-[11px] text-ink-muted space-y-1.5 leading-relaxed">
            <div className="flex items-start gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Demo credentials: <code className="text-ink font-semibold">admin</code> /{' '}
                <code className="text-ink font-semibold">ssmpl2026</code>. You can change both inside Admin Settings after signing in.
              </span>
            </div>
            <p className="text-[10px]">
              Passwords are stored as salted SHA-256 hashes for this browser preview. For production multi-device access, connect server-side authentication (e.g. Supabase Auth).
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
