'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { createBrowserClient } from '@/lib/supabase';

export type AdminRole = 'super_admin' | 'operations' | 'support' | null;

interface AdminContextType {
  adminRole: AdminRole;
  adminEmail: string;
  adminName: string;
  setAdminRole: (role: AdminRole) => void;
  can: (action: 'write' | 'approve' | 'settings' | 'logs' | 'export') => boolean;
}

const AdminContext = createContext<AdminContextType>({
  adminRole: null,
  adminEmail: '',
  adminName: '',
  setAdminRole: () => {},
  can: () => false,
});

export function AdminProvider({ children }: { children: ReactNode }) {
  const [adminRole, setAdminRole] = useState<AdminRole>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');

  useEffect(() => {
    const supabase = createBrowserClient();
    supabase.auth.getUser().then(async (res: { data: { user: User | null } }) => {
      const user = res.data?.user;
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('admin_role, full_name, email')
        .eq('id', user.id)
        .single();
      if (data?.admin_role) {
        setAdminRole(data.admin_role as AdminRole);
        setAdminEmail(data.email || user.email || '');
        setAdminName(data.full_name || '');
      }
    });
  }, []);

  const can = (action: 'write' | 'approve' | 'settings' | 'logs' | 'export') => {
    if (adminRole === 'super_admin') return true;
    if (adminRole === 'operations') return action === 'write' || action === 'approve';
    return false; // support = read-only
  };

  return (
    <AdminContext.Provider value={{ adminRole, adminEmail, adminName, setAdminRole, can }}>
      {children}
    </AdminContext.Provider>
  );
}

export const useAdmin = () => useContext(AdminContext);
