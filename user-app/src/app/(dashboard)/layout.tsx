'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isUserAuthenticated } from '@/lib/auth';
import Link from 'next/link';
import { Sidebar } from '@/components/ui/Sidebar';
import { Spinner } from '@/components/ui/Spinner';
import { EmergencyActivationProvider } from '@/components/safety/EmergencyActivationProvider';
import { JourneyGuardianProvider } from '@/components/safety/JourneyGuardianProvider';

export default function UserDashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isVerifying, setIsVerifying] = useState(true);

  useEffect(() => {
    if (!isUserAuthenticated()) {
      router.push('/login');
    } else {
      setIsVerifying(false);
    }
  }, [router]);

  if (isVerifying) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <Spinner size="lg" label="Securing session and personal vault..." />
      </div>
    );
  }

  return (
    <JourneyGuardianProvider>
    <EmergencyActivationProvider>
      <div className="min-h-screen bg-bg">
        <Sidebar />
        <main className="min-h-screen px-4 pb-24 pt-20 sm:px-6 lg:ml-72 lg:px-8 lg:pb-8 lg:pt-8">
          {children}
        </main>
        <Link
        aria-label="Open Emergency Center"
        className="fixed bottom-5 right-4 z-30 inline-flex min-h-12 items-center gap-2 rounded-full border border-danger/60 bg-danger px-5 py-3 text-sm font-extrabold text-white shadow-xl shadow-danger/30 transition hover:scale-[1.02] focus:outline-none focus:ring-4 focus:ring-danger/30 sm:right-6 lg:right-8"
        href="/emergency"
      >
        <span aria-hidden="true" className="text-base">!</span>
        Emergency
        </Link>
      </div>
    </EmergencyActivationProvider>
    </JourneyGuardianProvider>
  );
}
