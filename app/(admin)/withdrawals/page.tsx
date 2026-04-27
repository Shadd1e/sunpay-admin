'use client';
import { useEffect, useState, useCallback } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { Loader2, X } from 'lucide-react';
import Badge from '@/components/Badge';
import { useToast } from '@/components/Toast';
import { useAdmin } from '@/context/AdminContext';
import { TableSkeleton } from '@/components/Skeleton';

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function WithdrawalsPage() {
  const supabase = createBrowserClient();
  const { toast } = useToast();
  const { can } = useAdmin();
  const [tab, setTab]           = useState<'pending'|'completed'|'failed'>('pending');
  const [items, setItems]       = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [actionModal, setActionModal] = useState<any>(null);
  const [inputVal, setInputVal] = useState('');
  const [saving, setSaving]     = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('withdrawals')
      .select('*, profiles!user_id(full_name, business_name)')
      .eq('status', tab)
      .order('created_at', { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  }, [tab]);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleAction(type: 'complete' | 'fail') {
    if (!actionModal) return;
    if (!inputVal.trim()) { toast('Please enter a value.', 'error'); return; }
    setSaving(true);
    const update = type === 'complete'
      ? { status: 'completed', flw_transfer_id: inputVal, completed_at: new Date().toISOString() }
      : { status: 'failed', notes: inputVal, failed_at: new Date().toISOString() };
    const { error } = await supabase.from('withdrawals').update(update).eq('id', actionModal.id);
    setSaving(false);
    if (error) { toast('Update failed.', 'error'); return; }
    toast(type === 'complete' ? 'Withdrawal marked as completed.' : 'Withdrawal marked as failed.');
    setActionModal(null); setInputVal(''); loadData();
  }

  const tabColors: Record<string, string> = { pending: 'gold', completed: 'green', failed: 'red' };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">Withdrawals</h1>
      </div>

      <div className="flex gap-1 bg-[#F0EDE6]/50 p-1 rounded-lg w-fit mb-6">
        {(['pending','completed','failed'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-semibold capitalize ${tab === t ? 'bg-white shadow-sm text-[#0C0C0A]' : 'text-[rgba(12,12,10,0.55)] hover:text-[#0C0C0A]'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[rgba(0,0,0,0.07)] bg-[#FAFAF8]">
              {['Merchant','Business','Amount SC','Amount ₦','Bank','Account','Requested',tab === 'completed' ? 'Reference' : tab === 'failed' ? 'Reason' : 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? <TableSkeleton rows={5} cols={8} /> : items.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-[rgba(12,12,10,0.4)]">No {tab} withdrawals.</td></tr>
            ) : items.map(w => (
              <tr key={w.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-[#FAFAF8]">
                <td className="px-4 py-3 text-xs font-semibold">{(w.profiles as any)?.full_name || '—'}</td>
                <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.6)]">{(w.profiles as any)?.business_name || '—'}</td>
                <td className="px-4 py-3 text-xs font-semibold text-[#E74C3C]">{Number(w.amount).toLocaleString()} SC</td>
                <td className="px-4 py-3 text-xs font-semibold">₦{Number(w.net_amount ?? w.amount).toLocaleString()}</td>
                <td className="px-4 py-3 text-xs">{w.bank_name}</td>
                <td className="px-4 py-3 text-xs font-mono">{w.account_number} · {w.account_name}</td>
                <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.5)] whitespace-nowrap">{fmtDate(w.created_at)}</td>
                <td className="px-4 py-3 text-xs">
                  {tab === 'pending' && can('write') ? (
                    <div className="flex gap-2">
                      <button onClick={() => { setActionModal({ ...w, actionType: 'complete' }); setInputVal(''); }}
                        className="text-xs font-semibold text-[#27AE60]">Mark Done</button>
                      <button onClick={() => { setActionModal({ ...w, actionType: 'fail' }); setInputVal(''); }}
                        className="text-xs font-semibold text-[#E74C3C]">Mark Failed</button>
                    </div>
                  ) : tab === 'completed' ? (
                    <span className="font-mono text-[rgba(12,12,10,0.6)]">{w.flw_transfer_id || '—'}</span>
                  ) : (
                    <span className="text-[rgba(12,12,10,0.6)]">{w.notes || '—'}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Action Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-card shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#0C0C0A]">
                {actionModal.actionType === 'complete' ? 'Mark Withdrawal Completed' : 'Mark Withdrawal Failed'}
              </h3>
              <button onClick={() => setActionModal(null)}><X size={18} /></button>
            </div>
            <p className="text-sm text-[rgba(12,12,10,0.6)] mb-4">
              {Number(actionModal.amount).toLocaleString()} SC for {(actionModal.profiles as any)?.full_name}
            </p>
            <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-2 uppercase">
              {actionModal.actionType === 'complete' ? 'Flutterwave Reference' : 'Failure Reason'}
            </label>
            <input value={inputVal} onChange={e => setInputVal(e.target.value)}
              className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#F5A623] mb-4"
              placeholder={actionModal.actionType === 'complete' ? 'FLW-REF-...' : 'Reason for failure'} />
            <button onClick={() => handleAction(actionModal.actionType)} disabled={saving}
              className={`w-full font-bold py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 disabled:opacity-50 ${actionModal.actionType === 'complete' ? 'bg-[#27AE60] text-white' : 'bg-[#E74C3C] text-white'}`}>
              {saving && <Loader2 size={14} className="animate-spin" />}
              {actionModal.actionType === 'complete' ? 'Mark Completed' : 'Mark Failed'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
