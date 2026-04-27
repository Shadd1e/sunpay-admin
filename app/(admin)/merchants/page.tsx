'use client';
import { useEffect, useState, useCallback } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { X, Loader2, ExternalLink, Star } from 'lucide-react';
import Badge from '@/components/Badge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { useAdmin } from '@/context/AdminContext';
import { TableSkeleton } from '@/components/Skeleton';

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function MerchantsPage() {
  const supabase = createBrowserClient();
  const { toast } = useToast();
  const { can } = useAdmin();
  const [activeTab, setActiveTab] = useState<'pending' | 'active'>('pending');
  const [applications, setApplications] = useState<any[]>([]);
  const [merchants, setMerchants]       = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);
  const [slideOver, setSlideOver]       = useState<any>(null);
  const [rejectModal, setRejectModal]   = useState<any>(null);
  const [rejectNote, setRejectNote]     = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState<any>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [appsRes, mercRes] = await Promise.all([
      supabase.from('merchant_applications')
        .select('*, profiles!user_id(full_name, email, sunpay_id)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
      supabase.from('profiles')
        .select('id, full_name, email, sunpay_id, avg_rating, total_ratings, suspended, bank_name, account_number, account_name, business_name, created_at')
        .eq('role', 'merchant')
        .order('created_at', { ascending: false }),
    ]);
    setApplications(appsRes.data ?? []);
    setMerchants(mercRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleApprove(app: any) {
    setActionLoading(true);
    const { error } = await supabase.from('profiles').update({ role: 'merchant' }).eq('id', app.user_id);
    if (!error) await supabase.from('merchant_applications').update({ status: 'approved' }).eq('id', app.id);
    setActionLoading(false);
    if (error) { toast('Approval failed.', 'error'); return; }
    toast(`${app.business_name} approved as merchant.`);
    setConfirmAction(null);
    setSlideOver(null);
    loadData();
  }

  async function handleReject(app: any) {
    if (!rejectNote.trim()) { toast('Please enter rejection notes.', 'error'); return; }
    setActionLoading(true);
    await supabase.from('profiles').update({ role: 'user' }).eq('id', app.user_id);
    await supabase.from('merchant_applications').update({ status: 'rejected', rejection_notes: rejectNote }).eq('id', app.id);
    setActionLoading(false);
    toast(`Application rejected.`);
    setRejectModal(null);
    setRejectNote('');
    loadData();
  }

  async function handleSuspendMerchant(merchant: any) {
    const next = !merchant.suspended;
    await supabase.from('profiles').update({ suspended: next }).eq('id', merchant.id);
    toast(`Merchant ${next ? 'suspended' : 'unsuspended'}.`);
    setConfirmAction(null);
    loadData();
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">Merchants</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#F0EDE6]/50 p-1 rounded-lg w-fit mb-6">
        {(['pending', 'active'] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-semibold capitalize transition-colors ${activeTab === t ? 'bg-white shadow-sm text-[#0C0C0A]' : 'text-[rgba(12,12,10,0.55)] hover:text-[#0C0C0A]'}`}>
            {t === 'pending' ? `Pending Applications${applications.length > 0 ? ` (${applications.length})` : ''}` : 'Active Merchants'}
          </button>
        ))}
      </div>

      {/* Pending Applications */}
      {activeTab === 'pending' && (
        <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgba(0,0,0,0.07)] bg-[#FAFAF8]">
                {['Business Name', 'Owner', 'CAC Number', 'Phone', 'Submitted', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <TableSkeleton rows={5} cols={6} /> : applications.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-[rgba(12,12,10,0.4)]">No pending applications — all caught up!</td></tr>
              ) : applications.map(app => (
                <tr key={app.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-[#FAFAF8]">
                  <td className="px-4 py-3 font-semibold">{app.business_name}</td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.7)]">{app.profiles?.full_name || '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{app.cac_number}</td>
                  <td className="px-4 py-3 text-xs">{app.phone}</td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.5)] whitespace-nowrap">{fmtDate(app.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => setSlideOver(app)} className="text-xs font-semibold text-[#F5A623] flex items-center gap-1">
                        <ExternalLink size={12} /> View Docs
                      </button>
                      {can('approve') && (
                        <>
                          <button onClick={() => setConfirmAction({ type: 'approve', app })} className="text-xs font-semibold text-[#27AE60]">Approve</button>
                          <button onClick={() => { setRejectModal(app); setRejectNote(''); }} className="text-xs font-semibold text-[#E74C3C]">Reject</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Active Merchants */}
      {activeTab === 'active' && (
        <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgba(0,0,0,0.07)] bg-[#FAFAF8]">
                {['Business', 'Owner', 'Email', 'Rating', 'Bank', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <TableSkeleton rows={5} cols={7} /> : merchants.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-[rgba(12,12,10,0.4)]">No active merchants yet.</td></tr>
              ) : merchants.map(m => (
                <tr key={m.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-[#FAFAF8]">
                  <td className="px-4 py-3 font-semibold">{m.business_name || '—'}</td>
                  <td className="px-4 py-3 text-xs">{m.full_name}</td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.6)] truncate max-w-[140px]">{m.email}</td>
                  <td className="px-4 py-3">
                    {m.avg_rating ? (
                      <div className="flex items-center gap-1">
                        <Star size={12} fill="#F5A623" className="text-[#F5A623]" />
                        <span className="text-xs font-semibold">{Number(m.avg_rating).toFixed(1)}</span>
                        <span className="text-xs text-[rgba(12,12,10,0.4)]">({m.total_ratings})</span>
                      </div>
                    ) : <span className="text-xs text-[rgba(12,12,10,0.4)]">No ratings</span>}
                  </td>
                  <td className="px-4 py-3 text-xs">{m.bank_name ? `${m.bank_name} ····${m.account_number?.slice(-4)}` : '—'}</td>
                  <td className="px-4 py-3"><Badge label={m.suspended ? 'Suspended' : 'Active'} variant={m.suspended ? 'red' : 'green'} /></td>
                  <td className="px-4 py-3">
                    {can('write') && (
                      <button onClick={() => setConfirmAction({ type: 'suspendMerchant', merchant: m })}
                        className={`text-xs font-semibold ${m.suspended ? 'text-[#27AE60]' : 'text-[#E74C3C]'}`}>
                        {m.suspended ? 'Unsuspend' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Document Slide-Over */}
      {slideOver && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-xl overflow-y-auto">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h3 className="font-bold text-[#0C0C0A]">{slideOver.business_name}</h3>
              <button onClick={() => setSlideOver(null)}><X size={18} /></button>
            </div>
            <div className="flex-1 p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase mb-1">Owner</p>
                <p className="text-sm font-medium">{slideOver.profiles?.full_name}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase mb-1">Email</p>
                <p className="text-sm">{slideOver.profiles?.email}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase mb-1">CAC Number</p>
                <p className="text-sm font-mono">{slideOver.cac_number}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase mb-1">Phone</p>
                <p className="text-sm">{slideOver.phone}</p>
              </div>
              {slideOver.cac_doc_url && (
                <div>
                  <p className="text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase mb-2">CAC Certificate</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={slideOver.cac_doc_url} alt="CAC Certificate" className="w-full rounded-lg border border-[rgba(0,0,0,0.1)]" />
                </div>
              )}
              {can('approve') && (
                <div className="flex gap-3 pt-4">
                  <button onClick={() => setConfirmAction({ type: 'approve', app: slideOver })}
                    className="flex-1 bg-[#27AE60] text-white font-bold py-2.5 rounded-lg text-sm">
                    Approve
                  </button>
                  <button onClick={() => { setRejectModal(slideOver); setRejectNote(''); setSlideOver(null); }}
                    className="flex-1 bg-[#E74C3C] text-white font-bold py-2.5 rounded-lg text-sm">
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-card shadow-xl w-full max-w-sm p-6">
            <h3 className="font-bold text-[#0C0C0A] mb-3">Reject Application</h3>
            <p className="text-sm text-[rgba(12,12,10,0.6)] mb-4">Please provide rejection notes for {rejectModal.business_name}.</p>
            <textarea value={rejectNote} onChange={e => setRejectNote(e.target.value)} rows={4}
              className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#E74C3C] mb-4 resize-none"
              placeholder="Reason for rejection…" />
            <div className="flex gap-3">
              <button onClick={() => setRejectModal(null)} className="flex-1 border border-[rgba(0,0,0,0.12)] text-sm font-semibold py-2 rounded-lg">Cancel</button>
              <button onClick={() => handleReject(rejectModal)} disabled={actionLoading}
                className="flex-1 bg-[#E74C3C] text-white font-bold py-2 rounded-lg text-sm flex items-center justify-center gap-2 disabled:opacity-50">
                {actionLoading && <Loader2 size={14} className="animate-spin" />}
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmAction}
        title={confirmAction?.type === 'approve' ? 'Approve Merchant' : confirmAction?.type === 'suspendMerchant' ? (confirmAction.merchant?.suspended ? 'Unsuspend Merchant' : 'Suspend Merchant') : ''}
        message={confirmAction?.type === 'approve'
          ? `Approve ${confirmAction?.app?.business_name} as a SunPay merchant?`
          : `Are you sure you want to ${confirmAction?.merchant?.suspended ? 'unsuspend' : 'suspend'} ${confirmAction?.merchant?.business_name}?`}
        confirmLabel={confirmAction?.type === 'approve' ? 'Approve' : (confirmAction?.merchant?.suspended ? 'Unsuspend' : 'Suspend')}
        danger={confirmAction?.type !== 'approve' && !confirmAction?.merchant?.suspended}
        onConfirm={() => {
          if (confirmAction?.type === 'approve') handleApprove(confirmAction.app);
          else handleSuspendMerchant(confirmAction.merchant);
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
