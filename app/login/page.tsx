'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@/lib/supabase';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const supabase = createBrowserClient();
    const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    if (authErr) {
      setError('Invalid email or password.');
      setLoading(false);
      return;
    }
    // Verify admin role
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, admin_role')
        .eq('id', user.id)
        .single();
      if (!profile || profile.role !== 'admin' || !profile.admin_role) {
        await supabase.auth.signOut();
        setError('Access denied — this account does not have admin access.');
        setLoading(false);
        return;
      }
    }
    router.push('/');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#FAFAF8] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="text-3xl font-extrabold text-[#0C0C0A] tracking-tight">SunPay</span>
          </div>
          <p className="text-sm font-semibold text-[#F5A623] tracking-widest uppercase">Administration</p>
        </div>

        <form onSubmit={handleLogin} className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] p-8">
          <h1 className="text-xl font-bold text-[#0C0C0A] mb-6">Sign in to Admin</h1>

          <div className="mb-4">
            <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-2 tracking-wide uppercase">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-3 text-sm font-medium text-[#0C0C0A] focus:outline-none focus:border-[#F5A623] transition-colors"
              placeholder="admin@sunpay.com.ng"
            />
          </div>

          <div className="mb-6">
            <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-2 tracking-wide uppercase">Password</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-3 text-sm font-medium text-[#0C0C0A] focus:outline-none focus:border-[#F5A623] transition-colors pr-10"
                placeholder="••••••••"
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[rgba(12,12,10,0.4)]">
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-[#E74C3C] font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#F5A623] text-black font-bold py-3 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            Sign In
          </button>
        </form>

        <p className="text-center text-xs text-[rgba(12,12,10,0.4)] mt-6">
          Sun Jade Nigeria Limited · SunPay Admin
        </p>
      </div>
    </div>
  );
}
