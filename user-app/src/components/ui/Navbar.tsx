'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearUserSession, getUserData } from '@/lib/auth';

const navLinks = [
  { name: 'Dashboard', href: '/dashboard', icon: '🏠' },
  { name: 'AI Safety Chat', href: '/chat', icon: '🤖' },
  { name: 'Live Voice', href: '/live', icon: '🎙️' },
  { name: 'Emergency SOS', href: '/emergency', icon: '🚨' },
  { name: 'Trusted Contacts', href: '/contacts', icon: '👥' },
  { name: 'Safety Tools', href: '/safety-tools', icon: '🛡️' },
  { name: 'Incident Vault', href: '/incidents', icon: '📁' },
];

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const userData = getUserData();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = () => {
    clearUserSession();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-bg/90 backdrop-blur-md border-b border-border/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand identity */}
        <Link href="/dashboard" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-brand flex items-center justify-center text-lg shadow-md shadow-primary/25">
            🛡️
          </div>
          <div>
            <span className="font-extrabold text-white text-base tracking-tight block">SafeSpace</span>
            <span className="text-[10px] text-primary-light font-medium uppercase tracking-widest block -mt-1">
              Check Before Chat
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-gradient-brand text-white shadow-sm font-semibold'
                    : 'text-text-secondary hover:text-white hover:bg-bg-elevated'
                }`}
              >
                <span>{link.icon}</span>
                <span>{link.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Action Icons: Emergency SOS, Notifications, Profile */}
        <div className="flex items-center gap-2.5">
          {/* Quick SOS Trigger Button */}
          <Link
            href="/emergency"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-danger/20 text-danger border border-danger/40 hover:bg-danger/30 text-xs font-bold transition-all shadow-md shadow-danger/20 animate-pulse"
          >
            <span>🚨</span>
            <span className="hidden sm:inline">SOS</span>
          </Link>

          {/* Notifications Bell */}
          <Link
            href="/notifications"
            className={`p-2 rounded-xl border border-border text-text-muted hover:text-white hover:bg-bg-elevated transition-colors ${
              pathname === '/notifications' ? 'bg-bg-elevated text-white' : ''
            }`}
            title="Notifications"
          >
            🔔
          </Link>

          {/* User Profile / Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-border">
            <Link
              href="/profile"
              className={`flex items-center gap-2 p-1 rounded-xl text-xs text-text-secondary hover:text-white ${
                pathname === '/profile' ? 'text-white' : ''
              }`}
            >
              <div className="w-8 h-8 rounded-full bg-primary/20 text-primary-light font-bold flex items-center justify-center text-xs border border-primary/30">
                {userData?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            </Link>

            <button
              onClick={handleSignOut}
              className="hidden sm:block p-1.5 text-xs text-text-muted hover:text-danger rounded-lg hover:bg-bg-elevated transition-colors"
              title="Sign Out"
            >
              Sign Out
            </button>
          </div>

          {/* Mobile hamburger menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-text-secondary hover:text-white hover:bg-bg-elevated"
            aria-label="Toggle navigation"
          >
            ☰
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-bg-surface border-b border-border px-4 py-3 space-y-1">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium ${
                  isActive
                    ? 'bg-gradient-brand text-white font-semibold'
                    : 'text-text-secondary hover:text-white hover:bg-bg-elevated'
                }`}
              >
                <span>{link.icon}</span>
                <span>{link.name}</span>
              </Link>
            );
          })}
          <div className="pt-2 border-t border-border mt-2">
            <button
              onClick={handleSignOut}
              className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-danger hover:bg-danger/10"
            >
              <span>🚪</span>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
