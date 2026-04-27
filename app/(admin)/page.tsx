'use client';
import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { Users, Store, ClipboardList, Coins, TrendingUp, Banknote } from 'lucide-react';
import Link from 'next/link';
import { SkeletonCard, TableSkeleton } from '@/components/Skeleton';
import { txTypeBadge } from '@/components/Badge';

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function fmtAmount(n: number) {
  return `₦${Math.abs(n).toLocaleString('en-NG')}`;
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  badge?: number;
  badgeColor?: 'gold' | 'red';
}

function StatCard({ label, value, icon, badge, badgeColor = 'gold' }: StatCardProps) {
  return (
    <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] p-6 flex items-start gap-4">
      <div className="w-10 h-10 rounded-xl bg-[#F5A623]/10 flex items-center justify-center text-[#F5A623] flex-shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide mb-1">{label}</p>
        <div className="flex items-center gap-2">
          <p className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">{value}</p>
          {badge !== undefined && badge > 0 && (
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${badgeColor === 'red' ? 'bg-[#E74C3C]/15 text-[#E74C3C]' : 'bg-[#F5A623]/15 text-[#b87c0f]'}`}>
              {badge}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const supabase = createBrowserClient();
  const [stats, setStats] = useState<any>(null);
  const [recentTxs, setRecentTxs] = useState<any[]>([]);
  const [pendingApps, setPendingApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const today = new Date(); today.setHours(0,0,0,0);

      const [usersRes, merchantsRes, pendingMerchRes, walletsRes, todayTxRes, pendingWithdRes, txRes, appsRes] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'user'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'merchant'),
        supabase.from('merchant_applications').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('wallets').select('balance'),
        supabase.from('transactions').select('amount').gte('created_at', today.toISOString()).in('type', ['topup','transfer_in','transfer_out','nfc_tap']),
        supabase.from('withdrawals').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('transactions').select('id, type, amount, description, created_at, user_id, profiles!user_id(full_name, sunpay_id)').order('created_at', { ascending: false }).limit(10),
        supabase.from('merchant_applications').select('id, business_name, created_at, profiles!user_id(full_name)').eq('status', 'pending').order('created_at', { ascending: false }).limit(5),
      ]);

      const totalCoins = (walletsRes.data ?? []).reduce((s: number, w: any) => s + (w.balance ?? 0), 0);
      const todayVol   = (todayTxRes.data ?? []).reduce((s: number, t: any) => s + Math.abs(t.amount ?? 0), 0);

      setStats({
        users:       usersRes.count ?? 0,
        merchants:   merchantsRes.count ?? 0,
        pendingMerc: pendingMerchRes.count ?? 0,
        totalCoins,
        todayVol,
        pendingWith: pendingWithdRes.count ?? 0,
      });
      setRecentTxs(txRes.data ?? []);
      setPendingApps(appsRes.data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">Dashboard</h1>
        <p className="text-sm text-[rgba(12,12,10,0.55)] mt-1">Welcome back. Here's what's happening in SunPay.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {loading ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />) : (
          <>
            <StatCard label="Total Users" value={stats.users.toLocaleString()} icon={<Users size={18} />} />
            <StatCard label="Total Merchants" value={stats.merchants.toLocaleString()} icon={<Store size={18} />} />
            <StatCard label="Pending Apps" value={stats.pendingMerc} icon={<ClipboardList size={18} />} badge={stats.pendingMerc} />
            <StatCard label="SunCoins in Circulation" value={stats.totalCoins.toLocaleString()} icon={<Coins size={18} />} />
            <StatCard label="Today's Volume" value={fmtAmount(stats.todayVol)} icon={<TrendingUp size={18} />} />
            <StatCard label="Pending Withdrawals" value={stats.pendingWith} icon={<Banknote size={18} />} badge={stats.pendingWith} badgeColor="red" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)]">
          <div className="px-6 py-4 border-b border-[rgba(0,0,0,0.07)] flex items-center justify-between">
            <h2 className="font-bold text-[#0C0C0A]">Recent Transactions</h2>
            <Link href="/transactions" className="text-xs font-semibold text-[#F5A623] hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(0,0,0,0.06)]">
                  <th className="px-4 py-2 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">Type</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">User</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">Amount</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">Date</th>
                </tr>
              </thead>
              <tbody>
                {loading ? <TableSkeleton rows={5} cols={4} /> : recentTxs.map(tx => (
                  <tr key={tx.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-gray-50">
                    <td className="px-4 py-3">{txTypeBadge(tx.type)}</td>
                    <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.7)]">{(tx.profiles as any)?.full_name || '—'}</td>
                    <td className={`px-4 py-3 text-right text-xs font-semibold ${tx.amount >= 0 ? 'text-[#27AE60]' : 'text-[#E74C3C]'}`}>
                      {tx.amount >= 0 ? '+' : ''}{tx.amount?.toLocaleString()} SC
                    </td>
                    <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.5)] whitespace-nowrap">{fmtDate(tx.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Merchant Applications */}
        <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)]">
          <div className="px-6 py-4 border-b border-[rgba(0,0,0,0.07)] flex items-center justify-between">
            <h2 className="font-bold text-[#0C0C0A]">Pending Applications</h2>
            <Link href="/merchants" className="text-xs font-semibold text-[#F5A623] hover:underline">Review all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(0,0,0,0.06)]">
                  <th className="px-4 py-2 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">Business</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">Owner</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">Submitted</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {loading ? <TableSkeleton rows={5} cols={4} /> : pendingApps.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-[rgba(12,12,10,0.4)]">No pending applications</td></tr>
                ) : pendingApps.map(app => (
                  <tr key={app.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-sm text-[#0C0C0A]">{app.business_name}</td>
                    <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.7)]">{(app.profiles as any)?.full_name || '—'}</td>
                    <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.5)] whitespace-nowrap">{fmtDate(app.created_at)}</td>
                    <td className="px-4 py-3">
                      <Link href="/merchants" className="text-xs font-semibold text-[#F5A623] hover:underline">Review</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
