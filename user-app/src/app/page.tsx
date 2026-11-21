'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isUserAuthenticated } from '@/lib/auth';
import { Spinner } from '@/components/ui/Spinner';

export default function UserHomePage() {
  const router = useRouter();

  useEffect(() => {
    if (isUserAuthenticated()) {
      router.replace('/dashboard');
    } else {
      router.replace('/login');
    }
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg">
      <div className="text-center px-4">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-brand mb-6 shadow-2xl shadow-primary/30 animate-pulse">
          <span className="text-4xl">🛡️</span>
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">SafeSpace 2026</h1>
        <p className="text-text-secondary text-sm mb-6">Your Safety. Your Privacy. Your Freedom.</p>
        <Spinner size="md" label="Loading SafeSpace..." />
      </div>
    </main>
  );
}
