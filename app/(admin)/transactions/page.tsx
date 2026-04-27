'use client';
import { useEffect, useState, useCallback } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { Download } from 'lucide-react';
import { txTypeBadge } from '@/components/Badge';
import { useAdmin } from '@/context/AdminContext';
import { TableSkeleton } from '@/components/Skeleton';

const PAGE = 20;
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const TX_TYPES = ['all','topup','transfer_out','transfer_in','nfc_tap','airtime','electricity','cable_tv','data','crypto_topup','admin_credit','referral_bonus','withdrawal'];

export default function TransactionsPage() {
  const supabase = createBrowserClient();
  const { can } = useAdmin();
  const [txs, setTxs]             = useState<any[]>([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(0);
  const [loading, setLoading]     = useState(true);
  const [typeFilter, setType]     = useState('all');
  const [dateFrom, setDateFrom]   = useState('');
  const [dateTo, setDateTo]       = useState('');
  const [minAmt, setMinAmt]       = useState('');
  const [maxAmt, setMaxAmt]       = useState('');

  const loadTxs = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('transactions')
      .select(`
        id, type, amount, description, reference, created_at, status,
        profiles!user_id(full_name, sunpay_id)
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * PAGE, (page + 1) * PAGE - 1);

    if (typeFilter !== 'all') q = q.eq('type', typeFilter);
    if (dateFrom) q = q.gte('created_at', dateFrom);
    if (dateTo)   q = q.lte('created_at', dateTo + 'T23:59:59');
    if (minAmt)   q = q.gte('amount', parseFloat(minAmt));
    if (maxAmt)   q = q.lte('amount', parseFloat(maxAmt));

    const { data, count } = await q;
    setTxs(data ?? []);
    setTotal(count ?? 0);
    setLoading(false);
  }, [page, typeFilter, dateFrom, dateTo, minAmt, maxAmt]);

  useEffect(() => { loadTxs(); }, [loadTxs]);

  function exportCSV() {
    const headers = ['Reference','Type','User','SunPay ID','Amount SC','NGN Value','Date'];
    const rows = txs.map(t => [
      t.reference || '',
      t.type,
      (t.profiles as any)?.full_name || '',
      (t.profiles as any)?.sunpay_id || '',
      t.amount,
      t.amount, // 1 SC = ₦1
      fmtDate(t.created_at),
    ]);
    const csv = [headers, ...rows].map(r => r.map(String).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `transactions_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  const pages = Math.ceil(total / PAGE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">Transactions</h1>
          <p className="text-sm text-[rgba(12,12,10,0.55)] mt-1">{total.toLocaleString()} total records</p>
        </div>
        {can('export') && (
          <button onClick={exportCSV} className="flex items-center gap-2 px-4 py-2 bg-[#F5A623] text-black font-semibold text-sm rounded-lg hover:opacity-90">
            <Download size={14} /> Export CSV
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] p-4 mb-4 flex flex-wrap gap-3">
        <select value={typeFilter} onChange={e => { setType(e.target.value); setPage(0); }}
          className="border border-[rgba(0,0,0,0.12)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#F5A623] capitalize">
          {TX_TYPES.map(t => <option key={t} value={t}>{t === 'all' ? 'All Types' : t.replace('_', ' ')}</option>)}
        </select>
        <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(0); }}
          className="border border-[rgba(0,0,0,0.12)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#F5A623]" />
        <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(0); }}
          className="border border-[rgba(0,0,0,0.12)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#F5A623]" />
        <input type="number" value={minAmt} onChange={e => setMinAmt(e.target.value)} placeholder="Min SC"
          className="w-24 border border-[rgba(0,0,0,0.12)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#F5A623]" />
        <input type="number" value={maxAmt} onChange={e => setMaxAmt(e.target.value)} placeholder="Max SC"
          className="w-24 border border-[rgba(0,0,0,0.12)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#F5A623]" />
        <button onClick={() => { setType('all'); setDateFrom(''); setDateTo(''); setMinAmt(''); setMaxAmt(''); setPage(0); }}
          className="px-3 py-2 text-xs font-semibold text-[rgba(12,12,10,0.55)] border border-[rgba(0,0,0,0.12)] rounded-lg hover:border-[#F5A623]">
          Clear Filters
        </button>
      </div>

      <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgba(0,0,0,0.07)] bg-[#FAFAF8]">
                {['Reference','Type','User','Amount SC','₦ Value','Date'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <TableSkeleton rows={8} cols={6} /> : txs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-[rgba(12,12,10,0.4)]">No transactions match your filters.</td></tr>
              ) : txs.map(tx => (
                <tr key={tx.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-[#FAFAF8]">
                  <td className="px-4 py-3 font-mono text-xs text-[rgba(12,12,10,0.6)] max-w-[120px] truncate">{tx.reference || '—'}</td>
                  <td className="px-4 py-3">{txTypeBadge(tx.type)}</td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.7)]">{(tx.profiles as any)?.full_name || '—'}</td>
                  <td className={`px-4 py-3 text-xs font-semibold ${tx.amount >= 0 ? 'text-[#27AE60]' : 'text-[#E74C3C]'}`}>
                    {tx.amount >= 0 ? '+' : ''}{tx.amount?.toLocaleString()} SC
                  </td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.7)]">₦{Math.abs(tx.amount ?? 0).toLocaleString()}</td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.5)] whitespace-nowrap">{fmtDate(tx.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="px-4 py-3 border-t border-[rgba(0,0,0,0.07)] flex items-center justify-between">
            <p className="text-xs text-[rgba(12,12,10,0.5)]">Page {page + 1} of {pages} · {total.toLocaleString()} records</p>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-3 py-1 text-xs font-semibold border border-[rgba(0,0,0,0.12)] rounded-lg disabled:opacity-40">Prev</button>
              <button disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)} className="px-3 py-1 text-xs font-semibold border border-[rgba(0,0,0,0.12)] rounded-lg disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
