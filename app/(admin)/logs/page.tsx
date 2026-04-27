'use client';
import { useEffect, useState, useCallback } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { RefreshCw, Trash2, Loader2 } from 'lucide-react';
import Badge from '@/components/Badge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { useAdmin } from '@/context/AdminContext';
import { TableSkeleton } from '@/components/Skeleton';

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const LEVEL_VARIANTS: Record<string, any> = { info: 'blue', error: 'red', transaction: 'gold', auth: 'purple' };

export default function LogsPage() {
  const supabase = createBrowserClient();
  const { toast } = useToast();
  const { adminRole } = useAdmin();
  const [logs, setLogs]           = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [levelFilter, setLevel]   = useState('all');
  const [dateFrom, setDateFrom]   = useState('');
  const [dateTo, setDateTo]       = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing]   = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('app_logs').select('*').order('created_at', { ascending: false }).limit(200);
    if (levelFilter !== 'all') q = q.eq('level', levelFilter);
    if (dateFrom) q = q.gte('created_at', dateFrom);
    if (dateTo)   q = q.lte('created_at', dateTo + 'T23:59:59');
    const { data } = await q;
    setLogs(data ?? []);
    setLoading(false);
  }, [levelFilter, dateFrom, dateTo]);

  useEffect(() => { if (adminRole === 'super_admin' || !adminRole) loadLogs(); }, [loadLogs, adminRole]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(loadLogs, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, loadLogs]);

  async function clearOldLogs() {
    setClearing(true);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const { error } = await supabase.from('app_logs').delete().lt('created_at', cutoff.toISOString());
    setClearing(false);
    setConfirmClear(false);
    if (error) { toast('Failed to clear logs.', 'error'); return; }
    toast('Logs older than 30 days deleted.');
    loadLogs();
  }

  if (adminRole && adminRole !== 'super_admin') {
    return (
      <div className="text-center py-20">
        <p className="text-lg font-bold text-[#E74C3C]">403 — Access Denied</p>
        <p className="text-sm text-[rgba(12,12,10,0.55)] mt-2">Logs are restricted to Super Admins.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">Application Logs</h1>
          <p className="text-sm text-[rgba(12,12,10,0.55)] mt-1">Last 200 entries shown.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-semibold text-[rgba(12,12,10,0.7)] cursor-pointer">
            <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} className="accent-[#F5A623]" />
            Auto-refresh (30s)
          </label>
          <button onClick={loadLogs} className="flex items-center gap-2 px-3 py-2 border border-[rgba(0,0,0,0.12)] text-sm font-semibold rounded-lg hover:border-[#F5A623]">
            <RefreshCw size={14} /> Refresh
          </button>
          <button onClick={() => setConfirmClear(true)}
            className="flex items-center gap-2 px-3 py-2 bg-[#E74C3C]/10 text-[#E74C3C] text-sm font-semibold rounded-lg hover:bg-[#E74C3C]/20">
            {clearing ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            Clear Old Logs
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <select value={levelFilter} onChange={e => setLevel(e.target.value)}
          className="border border-[rgba(0,0,0,0.12)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#F5A623]">
          <option value="all">All Levels</option>
          <option value="info">Info</option>
          <option value="error">Error</option>
          <option value="transaction">Transaction</option>
          <option value="auth">Auth</option>
        </select>
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
          className="border border-[rgba(0,0,0,0.12)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#F5A623]" />
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
          className="border border-[rgba(0,0,0,0.12)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#F5A623]" />
      </div>

      <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgba(0,0,0,0.07)] bg-[#FAFAF8]">
                {['Level','Event','Message','User ID','Timestamp'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <TableSkeleton rows={8} cols={5} /> : logs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-[rgba(12,12,10,0.4)]">No logs found.</td></tr>
              ) : logs.map(log => (
                <tr key={log.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-[#FAFAF8]">
                  <td className="px-4 py-3"><Badge label={log.level} variant={LEVEL_VARIANTS[log.level] ?? 'gray'} /></td>
                  <td className="px-4 py-3 text-xs font-mono text-[rgba(12,12,10,0.6)]">{log.event || '—'}</td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.8)] max-w-[240px] truncate">
                    {typeof log.data === 'string' ? log.data : JSON.stringify(log.data)}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-[rgba(12,12,10,0.5)] truncate max-w-[120px]">{log.user_id || '—'}</td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.5)] whitespace-nowrap">{fmtDate(log.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear Old Logs"
        message="Delete all application logs older than 30 days? This cannot be undone."
        confirmLabel="Delete Logs"
        danger
        onConfirm={clearOldLogs}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
