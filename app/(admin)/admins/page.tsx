'use client';
import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { X, Loader2, Plus } from 'lucide-react';
import Badge from '@/components/Badge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { useAdmin } from '@/context/AdminContext';
import { TableSkeleton } from '@/components/Skeleton';

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' });
}

const ROLES = ['super_admin', 'operations', 'support'] as const;
type Role = typeof ROLES[number];

const roleBadge: Record<Role, any> = {
  super_admin: 'gold',
  operations:  'blue',
  support:     'gray',
};

export default function AdminsPage() {
  const supabase = createBrowserClient();
  const { toast } = useToast();
  const { adminRole, adminEmail } = useAdmin();
  const [admins, setAdmins]     = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole]   = useState<Role>('support');
  const [addLoading, setAddLoading] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState<any>(null);

  async function loadAdmins() {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email, admin_role, created_at')
      .eq('role', 'admin')
      .order('created_at', { ascending: false });
    setAdmins(data ?? []);
    setLoading(false);
  }

  useEffect(() => { if (adminRole === 'super_admin' || !adminRole) loadAdmins(); }, [adminRole]);

  async function handleAddAdmin() {
    if (!newEmail.trim()) { toast('Enter an email.', 'error'); return; }
    setAddLoading(true);
    const { data: existing } = await supabase.from('profiles').select('id').eq('email', newEmail.trim()).single();
    if (!existing) { toast('No SunPay account found for that email.', 'error'); setAddLoading(false); return; }
    const { error } = await supabase.from('profiles').update({ role: 'admin', admin_role: newRole }).eq('id', existing.id);
    setAddLoading(false);
    if (error) { toast('Failed to add admin.', 'error'); return; }
    toast(`${newEmail} added as ${newRole.replace('_', ' ')}.`);
    setAddModal(false); setNewEmail(''); setNewRole('support');
    loadAdmins();
  }

  async function handleChangeRole(admin: any, newAdminRole: Role) {
    await supabase.from('profiles').update({ admin_role: newAdminRole }).eq('id', admin.id);
    toast(`Role updated to ${newAdminRole.replace('_', ' ')}.`);
    loadAdmins();
  }

  async function handleRevoke(admin: any) {
    await supabase.from('profiles').update({ role: 'user', admin_role: null }).eq('id', admin.id);
    toast(`${admin.full_name || admin.email} admin access revoked.`);
    setConfirmRevoke(null);
    loadAdmins();
  }

  if (adminRole && adminRole !== 'super_admin') {
    return (
      <div className="text-center py-20">
        <p className="text-lg font-bold text-[#E74C3C]">403 — Access Denied</p>
        <p className="text-sm text-[rgba(12,12,10,0.55)] mt-2">Admin management is restricted to Super Admins.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0C0C0A] tracking-tight">Admin Accounts</h1>
          <p className="text-sm text-[rgba(12,12,10,0.55)] mt-1">Manage who has access to the admin dashboard.</p>
        </div>
        <button onClick={() => setAddModal(true)}
          className="flex items-center gap-2 bg-[#F5A623] text-black font-bold px-4 py-2.5 rounded-lg text-sm hover:opacity-90">
          <Plus size={16} /> Add Admin
        </button>
      </div>

      <div className="bg-white rounded-card shadow-card border border-[rgba(0,0,0,0.07)] overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[rgba(0,0,0,0.07)] bg-[#FAFAF8]">
              {['Name','Email','Role','Added','Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[rgba(12,12,10,0.55)] uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? <TableSkeleton rows={3} cols={5} /> : admins.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-[rgba(12,12,10,0.4)]">No admin accounts found.</td></tr>
            ) : admins.map(a => {
              const isMe = a.email === adminEmail;
              return (
                <tr key={a.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-[#FAFAF8]">
                  <td className="px-4 py-3 font-semibold text-[#0C0C0A]">{a.full_name || '—'} {isMe && <span className="text-xs text-[rgba(12,12,10,0.4)]">(you)</span>}</td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.6)]">{a.email}</td>
                  <td className="px-4 py-3"><Badge label={a.admin_role?.replace('_',' ') ?? '—'} variant={roleBadge[a.admin_role as Role] ?? 'gray'} /></td>
                  <td className="px-4 py-3 text-xs text-[rgba(12,12,10,0.5)] whitespace-nowrap">{fmtDate(a.created_at)}</td>
                  <td className="px-4 py-3">
                    {!isMe && (
                      <div className="flex items-center gap-3">
                        <select
                          value={a.admin_role ?? ''}
                          onChange={e => handleChangeRole(a, e.target.value as Role)}
                          className="border border-[rgba(0,0,0,0.12)] rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-[#F5A623]"
                        >
                          {ROLES.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                        </select>
                        <button onClick={() => setConfirmRevoke(a)} className="text-xs font-semibold text-[#E74C3C] hover:underline">Revoke</button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Admin Modal */}
      {addModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-card shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#0C0C0A]">Add Admin Account</h3>
              <button onClick={() => setAddModal(false)}><X size={18} /></button>
            </div>
            <p className="text-xs text-[rgba(12,12,10,0.55)] mb-4">Enter the email of an existing SunPay user to grant admin access.</p>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-2 uppercase">Email</label>
              <input value={newEmail} onChange={e => setNewEmail(e.target.value)} type="email"
                className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#F5A623]"
                placeholder="user@example.com" />
            </div>
            <div className="mb-5">
              <label className="block text-xs font-semibold text-[rgba(12,12,10,0.55)] mb-2 uppercase">Role</label>
              <select value={newRole} onChange={e => setNewRole(e.target.value as Role)}
                className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#F5A623]">
                {ROLES.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
              </select>
            </div>
            <button onClick={handleAddAdmin} disabled={addLoading}
              className="w-full bg-[#F5A623] text-black font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">
              {addLoading && <Loader2 size={14} className="animate-spin" />}
              Add Admin
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmRevoke}
        title="Revoke Admin Access"
        message={`Remove admin access for ${confirmRevoke?.full_name || confirmRevoke?.email}? They will lose all admin privileges immediately.`}
        confirmLabel="Revoke Access"
        danger
        onConfirm={() => handleRevoke(confirmRevoke)}
        onCancel={() => setConfirmRevoke(null)}
      />
    </div>
  );
}
