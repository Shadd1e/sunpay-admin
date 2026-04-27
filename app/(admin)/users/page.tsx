'use client';
import { useEffect, useState, useCallback } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { Search, ChevronDown, ChevronUp, X, Loader2 } from 'lucide-react';
import Badge from '@/components/Badge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { useAdmin } from '@/context/AdminContext';
import { TableSkeleton } from '@/components/Skeleton';

const PAGE = 20;
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' });
}

function Avatar({ name }: { name: string }) {
  const initials = name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase() || '?';
  return (
    <div className="w-8 h-8 rounded-full bg-[#F5A623]/20 flex items-center justify-center text-[#b87c0f] text-xs font-bold flex-shrink-0">
      {initials}
    </div>
  );
}

export default function UsersPage() {
  const supabase = createBrowserClient();
  const { toast } = useToast();
  const { can } = useAdmin();

  const [users, setUsers]           = useState<any[]>([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(0);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [debouncedSearch, setDebounced] = useState('');
  const [filter, setFilter]         = useState<'all' | 'active' | 'suspended'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedData, setExpandedData] = useState<any>(null);
  const [creditModal, setCreditModal]   = useState<{ userId: string; name: string } | null>(null);
  const [creditAmt, setCreditAmt]       = useState('');
  const [creditNote, setCreditNote]     = useState('');
  const [creditLoading, setCreditLoading] = useState(false);
  const [confirmSuspend, setConfirmSuspend] = useState<any>(null);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('profiles')
      .select('id, full_name, email, sunpay_id, role, suspended, created_at', { count: 'exact' })
      .in('role', ['user', 'merchant', 'pending_merchant'])
      .order('created_at', { ascending: false })
      .range(page * PAGE, (page + 1) * PAGE - 1);

    if (debouncedSearch) {
      q = q.or(`full_name.ilike.%${debouncedSearch}%,email.ilike.%${debouncedSearch}%,sunpay_id.ilike.%${debouncedSearch}%`);
    }
    if (filter === 'suspended') q = q.eq('suspended', true);
    if (filter === 'active')    q = q.eq('suspended', false);

    const { data, count } = await q;
    setUsers(data ?? []);
    setTotal(count ?? 0);
    setLoading(false);
  }, [page, debouncedSearch, filter]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  async function loadExpanded(userId: string) {
    if (expandedId === userId) { setExpandedId(null); return; }
    setExpandedId(userId);
    const [txRes, walletRes, refRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(10),
      supabase.from('wallets').select('balance').eq('user_id', userId).single(),
      supabase.from('profiles').select('id, full_name').eq('referred_by_user_id', userId),
    ]);
    setExpandedData({ txs: txRes.data ?? [], balance: walletRes.data?.balance ?? 0, referrals: refRes.data ?? [] });
  }

  async function handleSuspend(user: any) {
    const next = !user.suspended;
    const { error } = await supabase.from('profiles').update({ suspended: next }).eq('id', user.id);
    if (error) { toast('Failed to update user.', 'error'); return; }
    toast(`User ${next ? 'suspended' : 'unsuspended'} successfully.`);
    setConfirmSuspend(null);
    loadUsers();
  }

  async function handleCredit() {
    if (!creditModal) return;
    const amt = parseFloat(creditAmt);
    if (isNaN(amt) || amt <= 0 || !creditNote.trim()) { toast('Enter a valid amount and note.', 'error'); return; }
    setCreditLoading(true);
    const { error } = await supabase.rpc('credit_wallet', { p_user_id: creditModal.userId, p_amount: amt });
    if (!error) {
      await supabase.from('transactions').insert({ user_id: creditModal.userId, type: 'admin_credit', amount: amt, description: creditNote });
    }
    setCreditLoading(false);
    if (error) { toast('Credit failed.', 'error'); return; }
    toast(`Credited ${amt} SC to ${creditModal.name}.`);
    setCreditModal(null); setCreditAmt(''); setCreditNote('');
  }

  const pages = Math.ceil(total / PAGE);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">Users</h1>
        <p className="text-sm text-[rgba(12,12,10,0.55)] mt-1">{total.toLocaleString()} total accounts</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[rgba(12,12,10,0.4)]" />
          <input
            value={search} onChange={e => { setSearch(e.target.value); setPage(0); }}
            className="w-full pl-9 pr-4 py-2.5 border border-[rgba(0,0,0,0.12)] rounded-lg text-sm focus:outline-none focus:border-[#F5A623]"
            placeholder="Search name, email, or SunPay ID…"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'active', 'suspended'] as const).map(f => (
            <button key={f} onClick={() => { setFilter(f); setPage(0); }}
              className={`px-3 py-2 rounded-lg text-xs font-semibold capitalize transition-colors ${filter === f ? 'bg-[#F5A623] text-black' : 'bg-white border border-[rgba(0,0,0,0.12)] text-[rgba(12,12,10,0.6)] hover:border-[#F5A623]'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgba(0,0,0,0.07)] bg-[#FAFAF8]">
                {['User','Email','SunPay ID','Balance','Role','Joined','Status',''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <TableSkeleton rows={8} cols={8} /> : users.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-[rgba(12,12,10,0.4)]">No users found</td></tr>
              ) : users.map(u => (
                <>
                  <tr key={u.id} className={`border-b border-[rgba(0,0,0,0.04)] hover:bg-[#FAFAF8] cursor-pointer ${expandedId === u.id ? 'bg-[#F5A623]/04' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={u.full_name || u.email} />
                        <span className="font-semibold text-[#0C0C0A] truncate max-w-[120px]">{u.full_name || '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.6)] truncate max-w-[160px]">{u.email}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[rgba(12,12,10,0.7)]">{u.sunpay_id || '—'}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#0C0C0A]">—</td>
                    <td className="px-4 py-3"><Badge label={u.role} variant={u.role === 'merchant' ? 'gold' : 'gray'} /></td>
                    <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.5)] whitespace-nowrap">{fmtDate(u.created_at)}</td>
                    <td className="px-4 py-3"><Badge label={u.suspended ? 'Suspended' : 'Active'} variant={u.suspended ? 'red' : 'green'} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => loadExpanded(u.id)} className="text-xs font-semibold text-[rgba(12,12,10,0.5)] hover:text-[#0C0C0A] flex items-center gap-1">
                          View {expandedId === u.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                        {can('write') && (
                          <>
                            <button onClick={() => setConfirmSuspend(u)} className={`text-xs font-semibold ${u.suspended ? 'text-[#27AE60]' : 'text-[#E74C3C]'}`}>
                              {u.suspended ? 'Unsuspend' : 'Suspend'}
                            </button>
                            <button onClick={() => setCreditModal({ userId: u.id, name: u.full_name })} className="text-xs font-semibold text-[#F5A623]">
                              Credit SC
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandedId === u.id && expandedData && (
                    <tr key={`${u.id}-exp`} className="bg-[#FAFAF8]">
                      <td colSpan={8} className="px-6 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-xs font-bold text-[rgba(12,12,10,0.55)] uppercase mb-2">Balance</p>
                            <p className="text-xl font-extrabold text-[#0C0C0A]">{expandedData.balance.toLocaleString()} SC</p>
                            <p className="text-xs text-[rgba(12,12,10,0.5)] mt-1">Referrals: {expandedData.referrals.length}</p>
                          </div>
                          <div className="md:col-span-2">
                            <p className="text-xs font-bold text-[rgba(12,12,10,0.55)] uppercase mb-2">Last 10 Transactions</p>
                            <div className="space-y-1">
                              {expandedData.txs.map((tx: any) => (
                                <div key={tx.id} className="flex justify-between text-xs">
                                  <span className="text-[rgba(12,12,10,0.7)]">{tx.description || tx.type}</span>
                                  <span className={`font-semibold ${tx.amount >= 0 ? 'text-[#27AE60]' : 'text-[#E74C3C]'}`}>
                                    {tx.amount >= 0 ? '+' : ''}{tx.amount} SC
                                  </span>
                                </div>
                              ))}
                              {expandedData.txs.length === 0 && <p className="text-xs text-[rgba(12,12,10,0.4)]">No transactions yet.</p>}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        {pages > 1 && (
          <div className="px-4 py-3 border-t border-[rgba(0,0,0,0.07)] flex items-center justify-between">
            <p className="text-xs text-[rgba(12,12,10,0.5)]">Page {page + 1} of {pages}</p>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-3 py-1 text-xs font-semibold border border-[rgba(0,0,0,0.12)] rounded-lg disabled:opacity-40">Prev</button>
              <button disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)} className="px-3 py-1 text-xs font-semibold border border-[rgba(0,0,0,0.12)] rounded-lg disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Suspend */}
      <ConfirmDialog
        open={!!confirmSuspend}
        title={confirmSuspend?.suspended ? 'Unsuspend User' : 'Suspend User'}
        message={`Are you sure you want to ${confirmSuspend?.suspended ? 'unsuspend' : 'suspend'} ${confirmSuspend?.full_name}?`}
        confirmLabel={confirmSuspend?.suspended ? 'Unsuspend' : 'Suspend'}
        danger={!confirmSuspend?.suspended}
        onConfirm={() => handleSuspend(confirmSuspend)}
        onCancel={() => setConfirmSuspend(null)}
      />

      {/* Credit Modal */}
      {creditModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-card shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#0C0C0A]">Credit SunCoins</h3>
              <button onClick={() => setCreditModal(null)}><X size={18} className="text-[rgba(12,12,10,0.4)]" /></button>
            </div>
            <p className="text-sm text-[rgba(12,12,10,0.6)] mb-4">Crediting to: <strong>{creditModal.name}</strong></p>
            <div className="mb-3">
              <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-1 uppercase tracking-wide">Amount (SC)</label>
              <input type="number" value={creditAmt} onChange={e => setCreditAmt(e.target.value)} className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#F5A623]" placeholder="e.g. 100" />
            </div>
            <div className="mb-5">
              <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-1 uppercase tracking-wide">Note (required)</label>
              <input value={creditNote} onChange={e => setCreditNote(e.target.value)} className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#F5A623]" placeholder="Reason for credit" />
            </div>
            <button onClick={handleCredit} disabled={creditLoading} className="w-full bg-[#F5A623] text-black font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">
              {creditLoading && <Loader2 size={14} className="animate-spin" />}
              Send SunCoins
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
