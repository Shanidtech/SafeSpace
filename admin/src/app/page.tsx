'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isAdminAuthenticated } from '@/lib/auth';
import { Spinner } from '@/components/ui/Spinner';

export default function AdminHomePage() {
  const router = useRouter();

  useEffect(() => {
    if (isAdminAuthenticated()) {
      router.replace('/dashboard');
    } else {
      router.replace('/login');
    }
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-brand shadow-lg shadow-primary/30 animate-pulse">
          <span className="text-2xl">🛡️</span>
        </div>
        <Spinner size="md" label="Entering SafeSpace Admin Portal..." />
      </div>
    </main>
  );
}
