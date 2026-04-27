'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Users, Store, Receipt, Banknote,
  Gift, Settings, Terminal, Shield, LogOut, Menu, X,
} from 'lucide-react';
import { useState } from 'react';
import { createBrowserClient } from '@/lib/supabase';
import { useAdmin } from '@/context/AdminContext';

const navItems = [
  { href: '/',             label: 'Dashboard',     icon: LayoutDashboard, roles: ['super_admin','operations','support'] },
  { href: '/users',        label: 'Users',         icon: Users,           roles: ['super_admin','operations','support'] },
  { href: '/merchants',    label: 'Merchants',     icon: Store,           roles: ['super_admin','operations','support'] },
  { href: '/transactions', label: 'Transactions',  icon: Receipt,         roles: ['super_admin','operations','support'] },
  { href: '/withdrawals',  label: 'Withdrawals',   icon: Banknote,        roles: ['super_admin','operations'] },
  { href: '/promotions',   label: 'Promotions',    icon: Gift,            roles: ['super_admin','operations'] },
  { href: '/settings',     label: 'Settings',      icon: Settings,        roles: ['super_admin'] },
  { href: '/logs',         label: 'Logs',          icon: Terminal,        roles: ['super_admin'] },
  { href: '/admins',       label: 'Admin Accounts',icon: Shield,          roles: ['super_admin'] },
];

const roleBadgeColors: Record<string, string> = {
  super_admin: 'bg-[#F5A623]/20 text-[#b87c0f]',
  operations:  'bg-blue-100 text-blue-700',
  support:     'bg-gray-100 text-gray-600',
};

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { adminRole, adminEmail, adminName } = useAdmin();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    const supabase = createBrowserClient();
    await supabase.auth.signOut();
    router.push('/login');
  }

  const visibleNav = navItems.filter(n => !adminRole || n.roles.includes(adminRole));

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-xl font-extrabold text-[#F5A623] tracking-tight">SunPay</span>
          <span className="text-xs font-bold text-[#F5A623]/60 tracking-[0.2em] uppercase mt-0.5">Admin</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 overflow-y-auto">
        {visibleNav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-6 py-3 text-sm font-medium transition-all relative
                ${active
                  ? 'text-[#F5A623] bg-[#F5A623]/08'
                  : 'text-[#F0EDE6]/70 hover:text-[#F0EDE6] hover:bg-white/5'
                }`}
            >
              {active && <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#F5A623] rounded-r" />}
              <Icon size={16} />
              <span className="lg:block hidden">{label}</span>
              <span className="lg:hidden block">{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom user info */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3 px-2">
          <div className="w-8 h-8 rounded-full bg-[#F5A623]/20 flex items-center justify-center text-[#F5A623] font-bold text-sm flex-shrink-0">
            {(adminName || adminEmail).charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0 lg:block hidden">
            <p className="text-xs font-semibold text-[#F0EDE6] truncate">{adminName || 'Admin'}</p>
            <p className="text-xs text-[#F0EDE6]/50 truncate">{adminEmail}</p>
          </div>
        </div>
        {adminRole && (
          <div className="px-2 mb-3 lg:block hidden">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${roleBadgeColors[adminRole] ?? 'bg-gray-100'}`}>
              {adminRole.replace('_', ' ')}
            </span>
          </div>
        )}
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#F0EDE6]/60 hover:text-[#E74C3C] rounded-lg hover:bg-white/5 transition-colors"
        >
          <LogOut size={14} />
          <span className="lg:block hidden">Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-sidebar text-[#F0EDE6] rounded-lg"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/60" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <aside className={`lg:hidden fixed inset-y-0 left-0 z-40 w-64 bg-sidebar transition-transform duration-200 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarContent />
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-16 xl:w-60 bg-sidebar fixed inset-y-0 left-0 z-30 transition-all duration-200">
        <SidebarContent />
      </aside>
    </>
  );
}
