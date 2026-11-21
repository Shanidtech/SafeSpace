'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { isAdminAuthenticated } from '@/lib/auth';
import { Sidebar } from '@/components/ui/Sidebar';
import { Header } from '@/components/ui/Header';
import { Spinner } from '@/components/ui/Spinner';

const pageTitles: Record<string, { title: string; description: string }> = {
  '/dashboard': {
    title: 'Overview Dashboard',
    description: 'System health, real-time telemetry, and key performance indicators',
  },
  '/users': {
    title: 'User Management',
    description: 'Account directory, security statuses, and activation controls',
  },
  '/emergency': {
    title: 'Emergency Alerts',
    description: 'Live SOS broadcasts, responder coordinates, and delivery confirmations',
  },
  '/hotspots': {
    title: 'Emergency Hotspots',
    description: 'Algorithmic 1 km spatial cluster detection (>3 distinct users)',
  },
  '/incidents': {
    title: 'Incident Monitoring',
    description: 'Aggregated metrics and categories (Strictly zero access to private evidence)',
  },
  '/gemini': {
    title: 'Gemini AI Management',
    description: 'Model parameters, token consumption, and service quotas',
  },
  '/gemini-live': {
    title: 'Gemini Live Control Center',
    description: 'Real-time voice stream telemetry, latency, and session controls',
  },
  '/analytics': {
    title: 'Analytics & Reports',
    description: 'Historical incident trajectories, user acquisition, and AI utilization',
  },
  '/settings': {
    title: 'Website Settings',
    description: 'Brand identity, system configuration, and public metadata',
  },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    if (!isAdminAuthenticated()) {
      router.push('/login');
    } else {
      setIsCheckingAuth(false);
    }
  }, [router, pathname]);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <Spinner size="lg" label="Verifying administrator session..." />
      </div>
    );
  }

  const currentMeta = pageTitles[pathname] || {
    title: 'SafeSpace Admin',
    description: 'Control Console',
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col lg:flex-row">
      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main content wrapper */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Header */}
        <Header
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          title={currentMeta.title}
          description={currentMeta.description}
        />

        {/* Page Content Body */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
