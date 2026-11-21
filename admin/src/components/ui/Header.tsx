'use client';

import React from 'react';
import { clearAdminSession } from '@/lib/auth';

interface HeaderProps {
  onToggleSidebar: () => void;
  title: string;
  description?: string;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar, title, description }) => {
  const handleLogout = () => {
    clearAdminSession();
    window.location.href = '/login';
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-4 bg-bg/80 backdrop-blur-md border-b border-border">
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-2 rounded-lg text-text-secondary hover:text-white hover:bg-bg-elevated"
          aria-label="Toggle Navigation"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div>
          <h2 className="text-xl font-bold text-text-primary tracking-tight">{title}</h2>
          {description && <p className="text-xs text-text-muted mt-0.5">{description}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Real-time system status indicator */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-bg-surface border border-border text-xs text-text-secondary">
          <span className="w-2 h-2 rounded-full bg-success"></span>
          <span>System Live</span>
        </div>

        {/* Super Admin badge */}
        <div className="flex items-center gap-2.5 pl-3 border-l border-border">
          <div className="w-8 h-8 rounded-full bg-gradient-brand flex items-center justify-center text-xs font-bold text-white shadow-sm">
            SA
          </div>
          <div className="hidden md:block text-left">
            <p className="text-xs font-semibold text-text-primary">Super Administrator</p>
            <p className="text-[10px] text-text-muted">Master Authority</p>
          </div>
          <button
            onClick={handleLogout}
            title="Log out"
            className="p-2 text-text-muted hover:text-danger hover:bg-bg-elevated rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
};
