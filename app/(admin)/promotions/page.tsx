'use client';
import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { Search, Loader2 } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { useAdmin } from '@/context/AdminContext';
import { TableSkeleton } from '@/components/Skeleton';

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function PromotionsPage() {
  const supabase = createBrowserClient();
  const { toast } = useToast();
  const { can, adminEmail } = useAdmin();

  const [target, setTarget]         = useState<'all' | 'specific'>('all');
  const [sunpayIdInput, setSunpayId] = useState('');
  const [lookupResult, setLookup]   = useState<any>(null);
  const [lookingUp, setLookingUp]   = useState(false);
  const [amount, setAmount]         = useState('');
  const [note, setNote]             = useState('');
  const [sending, setSending]       = useState(false);
  const [userCount, setUserCount]   = useState(0);
  const [history, setHistory]       = useState<any[]>([]);
  const [histLoading, setHistLoading] = useState(true);

  useEffect(() => {
    supabase.from('profiles').select('*', { count: 'exact', head: true }).in('role', ['user','merchant']).then(({ count }: { count: number | null }) => setUserCount(count ?? 0));
    loadHistory();
  }, []);

  async function loadHistory() {
    setHistLoading(true);
    const { data } = await supabase
      .from('transactions')
      .select('id, amount, description, created_at, user_id')
      .eq('type', 'admin_credit')
      .order('created_at', { ascending: false })
      .limit(50);
    setHistory(data ?? []);
    setHistLoading(false);
  }

  async function handleLookup() {
    if (!sunpayIdInput.trim()) return;
    setLookingUp(true);
    const { data } = await supabase.from('profiles').select('id, full_name, sunpay_id').eq('sunpay_id', sunpayIdInput.trim()).single();
    setLookup(data ?? null);
    if (!data) toast('No user found with that SunPay ID.', 'error');
    setLookingUp(false);
  }

  async function handleSend() {
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) { toast('Enter a valid amount.', 'error'); return; }
    if (!note.trim()) { toast('Note is required.', 'error'); return; }
    if (target === 'specific' && !lookupResult) { toast('Look up a user first.', 'error'); return; }

    setSending(true);
    const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const SERVICE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    try {
      const body: any = { amount: amt, note };
      if (target === 'specific') body.user_id = lookupResult.id;
      else body.all_users = true;

      const res = await fetch(`${SUPABASE_URL}/functions/v1/admin-credit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error);

      const credited = json.credited ?? 1;
      toast(`Successfully credited ${amt} SC to ${credited} user${credited > 1 ? 's' : ''}.`);
      setAmount(''); setNote(''); setLookup(null); setSunpayId('');
      loadHistory();
    } catch (e: any) {
      toast(e.message ?? 'Failed to send SunCoins.', 'error');
    }
    setSending(false);
  }

  if (!can('write')) {
    return (
      <div className="text-center py-20 text-[rgba(12,12,10,0.4)] text-sm">
        <p className="font-semibold">No access to this page.</p>
      </div>
    );
  }

  const previewCount = target === 'all' ? userCount : (lookupResult ? 1 : 0);
  const previewTotal = previewCount * (parseFloat(amount) || 0);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">Promotions</h1>
        <p className="text-sm text-[rgba(12,12,10,0.55)] mt-1">Send promotional SunCoins to users.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Send Form */}
        <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] p-6">
          <h2 className="font-bold text-[#0C0C0A] mb-5">Send Promotional SunCoins</h2>

          <div className="flex gap-4 mb-5">
            {(['all', 'specific'] as const).map(t => (
              <label key={t} className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={target === t} onChange={() => { setTarget(t); setLookup(null); }}
                  className="accent-[#F5A623]" />
                <span className="text-sm font-semibold capitalize">{t === 'all' ? 'All Active Users' : 'Specific User'}</span>
              </label>
            ))}
          </div>

          {target === 'specific' && (
            <div className="mb-5">
              <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-2 uppercase">SunPay ID</label>
              <div className="flex gap-2">
                <input value={sunpayIdInput} onChange={e => setSunpayId(e.target.value)}
                  className="flex-1 border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#F5A623]"
                  placeholder="e.g. SP-XXXXXXXX" />
                <button onClick={handleLookup} disabled={lookingUp}
                  className="px-4 py-2 bg-[#F5A623] text-black font-semibold text-sm rounded-lg flex items-center gap-2 disabled:opacity-50">
                  {lookingUp ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                  Look Up
                </button>
              </div>
              {lookupResult && (
                <div className="mt-2 px-3 py-2 bg-[#27AE60]/10 border border-[#27AE60]/30 rounded-lg">
                  <p className="text-xs font-semibold text-[#27AE60]">Found: {lookupResult.full_name} ({lookupResult.sunpay_id})</p>
                </div>
              )}
            </div>
          )}

          <div className="mb-4">
            <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-2 uppercase">Amount in SunCoins</label>
            <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
              className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#F5A623]"
              placeholder="e.g. 50" />
          </div>

          <div className="mb-5">
            <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-2 uppercase">Note / Reason (required)</label>
            <input value={note} onChange={e => setNote(e.target.value)}
              className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#F5A623]"
              placeholder="e.g. Easter promotional bonus" />
          </div>

          {amount && previewCount > 0 && (
            <div className="mb-5 px-4 py-3 bg-[#F5A623]/08 border border-[#F5A623]/30 rounded-lg text-sm">
              <p className="font-semibold text-[#0C0C0A]">
                This will credit <span className="text-[#F5A623]">{parseFloat(amount).toLocaleString()} SC</span> to{' '}
                <span className="text-[#F5A623]">{previewCount.toLocaleString()} user{previewCount > 1 ? 's' : ''}</span>,
                totalling <span className="text-[#F5A623]">{previewTotal.toLocaleString()} SC</span>.
              </p>
            </div>
          )}

          <button onClick={handleSend} disabled={sending}
            className="w-full bg-[#F5A623] text-black font-bold py-3 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">
            {sending && <Loader2 size={16} className="animate-spin" />}
            Send SunCoins
          </button>
        </div>

        {/* History */}
        <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)]">
          <div className="px-6 py-4 border-b border-[rgba(0,0,0,0.07)]">
            <h2 className="font-bold text-[#0C0C0A]">Promotional History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(0,0,0,0.07)] bg-[#FAFAF8]">
                  <th className="px-4 py-2 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase">Date</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase">Note</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase">Amount</th>
                </tr>
              </thead>
              <tbody>
                {histLoading ? <TableSkeleton rows={5} cols={3} /> : history.length === 0 ? (
                  <tr><td colSpan={3} className="px-4 py-8 text-center text-sm text-[rgba(12,12,10,0.4)]">No promotions sent yet.</td></tr>
                ) : history.map(h => (
                  <tr key={h.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-[#FAFAF8]">
                    <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.5)] whitespace-nowrap">{fmtDate(h.created_at)}</td>
                    <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.7)] truncate max-w-[160px]">{h.description || '—'}</td>
                    <td className="px-4 py-3 text-right text-xs font-semibold text-[#27AE60]">+{h.amount} SC</td>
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
