'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clearAdminSession } from '@/lib/auth';

interface NavItem {
  name: string;
  href: string;
  icon: string;
}

const navItems: NavItem[] = [
  { name: 'Overview Dashboard', href: '/dashboard', icon: '📊' },
  { name: 'User Management', href: '/users', icon: '👥' },
  { name: 'Emergency Alerts', href: '/emergency', icon: '🚨' },
  { name: 'Emergency Hotspots', href: '/hotspots', icon: '📍' },
  { name: 'Incident Monitoring', href: '/incidents', icon: '🛡️' },
  { name: 'AI Management', href: '/gemini', icon: '🤖' },
  { name: 'Gemini Live Control', href: '/gemini-live', icon: '🎙️' },
  { name: 'Analytics & Reports', href: '/analytics', icon: '📈' },
  { name: 'Website Settings', href: '/settings', icon: '⚙️' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();

  const handleLogout = () => {
    clearAdminSession();
    window.location.href = '/login';
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-bg-surface border-r border-border flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-brand flex items-center justify-center shadow-md shadow-primary/30">
              <span className="text-xl">🛡️</span>
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-wide">SafeSpace</h1>
              <p className="text-[10px] text-primary-light font-medium uppercase tracking-wider">
                Admin Console
              </p>
            </div>
          </Link>

          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-text-muted hover:text-white hover:bg-bg-elevated"
          >
            ✕
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-brand text-white shadow-md shadow-primary/25 font-semibold'
                    : 'text-text-secondary hover:text-white hover:bg-bg-elevated'
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer with Super Admin indicator and Logout */}
        <div className="p-4 border-t border-border bg-bg-card/40">
          <div className="flex items-center justify-between mb-3 px-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <span className="text-xs text-text-muted">Super Admin</span>
            </div>
            <span className="text-[10px] bg-primary/20 text-primary-light px-2 py-0.5 rounded-full border border-primary/30">
              Active
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-danger bg-danger/10 hover:bg-danger/20 border border-danger/30 transition-colors"
          >
            <span>🚪</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
