'use client';
import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { Loader2, Save } from 'lucide-react';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { useAdmin } from '@/context/AdminContext';

interface Setting {
  key: string;
  label: string;
  description: string;
  value: string;
  type: 'number' | 'text';
}

const SETTING_KEYS: Omit<Setting, 'value'>[] = [
  { key: 'seconds_per_sc',       label: 'Seconds per SunCoin',                   description: 'How many car wash seconds does 1 SC purchase?', type: 'number' },
  { key: 'min_topup_ngn',        label: 'Minimum Top-Up Amount (₦)',              description: 'Minimum amount a user can add to their wallet.',  type: 'number' },
  { key: 'max_topup_ngn',        label: 'Maximum Top-Up Amount (₦)',              description: 'Maximum amount a user can add per transaction.',  type: 'number' },
  { key: 'min_withdrawal_sc',    label: 'Minimum Merchant Withdrawal (SC)',        description: 'Minimum SunCoins required to initiate a withdrawal.', type: 'number' },
  { key: 'max_withdrawal_sc_day',label: 'Maximum Merchant Withdrawal per Day (SC)',description: 'Max SC a merchant can withdraw in 24 hours.',   type: 'number' },
  { key: 'checkout_min_ngn',     label: 'Checkout Minimum Payment (₦)',           description: 'Minimum ₦ payment accepted at checkout.',       type: 'number' },
  { key: 'checkout_max_ngn',     label: 'Checkout Maximum Payment (₦)',           description: 'Maximum ₦ payment accepted at checkout.',       type: 'number' },
];

export default function SettingsPage() {
  const supabase = createBrowserClient();
  const { toast } = useToast();
  const { adminRole } = useAdmin();
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [confirm, setConfirm]   = useState(false);

  useEffect(() => {
    if (adminRole && adminRole !== 'super_admin') return;
    supabase.from('system_settings').select('key, value').then(({ data }: { data: any[] | null }) => {
      const map: Record<string, string> = {};
      (data ?? []).forEach((r: any) => { map[r.key] = r.value; });
      setSettings(SETTING_KEYS.map(k => ({ ...k, value: map[k.key] ?? '' })));
      setLoading(false);
    });
  }, [adminRole]);

  function updateValue(key: string, val: string) {
    setSettings(s => s.map(x => x.key === key ? { ...x, value: val } : x));
  }

  async function saveAll() {
    setSaving(true);
    for (const s of settings) {
      await supabase.from('system_settings').upsert({ key: s.key, value: s.value }, { onConflict: 'key' });
    }
    setSaving(false);
    setConfirm(false);
    toast('Settings saved successfully.');
  }

  if (adminRole && adminRole !== 'super_admin') {
    return (
      <div className="text-center py-20">
        <p className="text-lg font-bold text-[#E74C3C]">403 — Access Denied</p>
        <p className="text-sm text-[rgba(12,12,10,0.55)] mt-2">Settings are restricted to Super Admins.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">System Settings</h1>
        <p className="text-sm text-[rgba(12,12,10,0.55)] mt-1">Configure SunPay platform parameters.</p>
      </div>

      <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] p-6">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {settings.map(s => (
              <div key={s.key}>
                <label className="block text-sm font-semibold text-[#0C0C0A] mb-1">{s.label}</label>
                <p className="text-xs text-[rgba(12,12,10,0.55)] mb-2">{s.description}</p>
                <input
                  type={s.type}
                  value={s.value}
                  onChange={e => updateValue(s.key, e.target.value)}
                  className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#F5A623]"
                  placeholder={`Enter ${s.label.toLowerCase()}`}
                />
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-[rgba(0,0,0,0.07)]">
          <button
            onClick={() => setConfirm(true)}
            disabled={saving || loading}
            className="flex items-center gap-2 bg-[#F5A623] text-black font-bold px-6 py-2.5 rounded-lg hover:opacity-90 disabled:opacity-50"
          >
            <Save size={16} />
            Save All Settings
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        title="Save Settings"
        message="Are you sure you want to update all system settings? This affects all users immediately."
        confirmLabel="Save All"
        onConfirm={saveAll}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
}
