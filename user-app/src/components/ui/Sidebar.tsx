'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearUserSession, getUserData } from '@/lib/auth';

type NavItem = {
  href: string;
  label: string;
  icon: string;
};

const primaryNavigation: NavItem[] = [
  { href: '/live', label: 'AI Live', icon: '✦' },
  { href: '/chat', label: 'Safety Chat', icon: '◌' },
  { href: '/emergency', label: 'Emergency Center', icon: '!' },
  { href: '/map', label: 'Map Viewer', icon: '⌖' },
  { href: '/journey', label: 'Journey Guardian', icon: '↗' },
  { href: '/fake-call', label: 'Fake Call', icon: '☎' },
  { href: '/academy', label: 'Self-Defense Academy', icon: '◇' },
  { href: '/dashboard', label: 'Safety Overview', icon: '⌂' },
  { href: '/contacts', label: 'Trusted Contacts', icon: '◎' },
  { href: '/incidents', label: 'Incident Wallet', icon: '▣' },
  { href: '/safety-tools', label: 'Digital Safety', icon: '◈' },
  { href: '/notifications', label: 'Notifications', icon: '◍' },
];

const accountNavigation: NavItem[] = [
  { href: '/profile', label: 'Profile & Settings', icon: '⚙' },
];

function NavigationLinks({
  compact,
  onNavigate,
}: {
  compact: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  const renderItem = (item: NavItem) => {
    const active = pathname === item.href;
    return (
      <Link
        aria-current={active ? 'page' : undefined}
        className={`group relative flex items-center rounded-2xl px-3 py-3 text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/60 ${
          active
            ? 'bg-gradient-brand text-white shadow-lg shadow-primary/20'
            : 'text-text-secondary hover:bg-white/[0.06] hover:text-white'
        } ${compact ? 'justify-center' : 'gap-3'}`}
        href={item.href}
        key={item.href}
        onClick={onNavigate}
        title={compact ? item.label : undefined}
      >
        <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center text-base font-semibold">
          {item.icon}
        </span>
        {!compact && <span className="truncate font-medium">{item.label}</span>}
      </Link>
    );
  };

  return (
    <>
      <nav aria-label="SafeSpace navigation" className="space-y-1">
        {primaryNavigation.map(renderItem)}
      </nav>
      <div className="mt-5 border-t border-white/10 pt-4">{accountNavigation.map(renderItem)}</div>
    </>
  );
}

export const Sidebar: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const user = getUserData();

  const signOut = () => {
    clearUserSession();
    router.push('/login');
  };

  const userInitial = user?.name?.trim().charAt(0).toUpperCase() || 'U';

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-white/10 bg-[#09090e]/90 px-4 backdrop-blur-xl lg:hidden">
        <Link className="flex items-center gap-2.5" href="/live">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-brand text-lg shadow-lg shadow-primary/30">✦</span>
          <span>
            <span className="block text-sm font-extrabold tracking-tight text-white">SafeSpace</span>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-primary-light">Check before chat</span>
          </span>
        </Link>
        <button
          aria-controls="mobile-safespace-navigation"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation"
          className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 text-xl text-white transition hover:bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-primary/70"
          onClick={() => setMobileOpen((open) => !open)}
          type="button"
        >
          {mobileOpen ? '×' : '☰'}
        </button>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close navigation" className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} type="button" />
          <aside id="mobile-safespace-navigation" className="relative flex h-full w-[min(19rem,86vw)] flex-col border-r border-white/10 bg-[#0d0d16] p-4 shadow-2xl">
            <div className="mb-7 flex items-center gap-3 px-2 pt-1">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-brand text-xl">✦</span>
              <div>
                <p className="text-base font-extrabold text-white">SafeSpace</p>
                <p className="text-[10px] uppercase tracking-[0.16em] text-primary-light">Your private safety space</p>
              </div>
            </div>
            <NavigationLinks compact={false} onNavigate={() => setMobileOpen(false)} />
            <div className="mt-auto border-t border-white/10 pt-4">
              <div className="mb-3 flex items-center gap-3 px-2">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-primary/25 text-xs font-bold text-primary-light">{userInitial}</span>
                <span className="truncate text-xs text-text-secondary">{user?.name || 'Your SafeSpace'}</span>
              </div>
              <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-text-secondary transition hover:bg-danger/10 hover:text-danger" onClick={signOut} type="button">
                <span aria-hidden="true">↪</span> Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <aside className={`fixed inset-y-0 left-0 z-40 hidden border-r border-white/10 bg-[#0b0b12]/95 px-3 py-5 backdrop-blur-xl transition-[width] duration-300 lg:flex lg:flex-col ${collapsed ? 'w-20' : 'w-72'}`}>
        <div className={`mb-7 flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1'}`}>
          <Link className={`flex items-center ${collapsed ? '' : 'gap-3'}`} href="/live" title={collapsed ? 'SafeSpace' : undefined}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-brand text-xl shadow-lg shadow-primary/30">✦</span>
            {!collapsed && (
              <span>
                <span className="block text-base font-extrabold tracking-tight text-white">SafeSpace</span>
                <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-primary-light">Check before chat</span>
              </span>
            )}
          </Link>
          {!collapsed && (
            <button aria-label="Collapse sidebar" className="grid h-8 w-8 place-items-center rounded-lg text-text-muted transition hover:bg-white/[0.07] hover:text-white focus:outline-none focus:ring-2 focus:ring-primary/70" onClick={() => setCollapsed(true)} type="button">‹</button>
          )}
        </div>

        <NavigationLinks compact={collapsed} />

        <div className="mt-auto border-t border-white/10 pt-4">
          {collapsed ? (
            <button aria-label="Expand sidebar" className="mb-4 grid h-10 w-full place-items-center rounded-xl text-text-muted transition hover:bg-white/[0.07] hover:text-white focus:outline-none focus:ring-2 focus:ring-primary/70" onClick={() => setCollapsed(false)} type="button">›</button>
          ) : (
            <div className="mb-3 flex items-center gap-3 px-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/25 text-xs font-bold text-primary-light">{userInitial}</span>
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-text-secondary">{user?.name || 'Your SafeSpace'}</span>
            </div>
          )}
          <button aria-label="Sign out" className={`flex w-full items-center rounded-xl px-3 py-3 text-sm text-text-secondary transition hover:bg-danger/10 hover:text-danger ${collapsed ? 'justify-center' : 'gap-3'}`} onClick={signOut} title={collapsed ? 'Sign out' : undefined} type="button">
            <span aria-hidden="true">↪</span>{!collapsed && 'Sign out'}
          </button>
        </div>
      </aside>
    </>
  );
};
