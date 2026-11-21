'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { setUserSession, isUserAuthenticated } from '@/lib/auth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function UserLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isUserAuthenticated()) {
      router.push('/dashboard');
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await api.post<{
        accessToken: string;
        refreshToken: string;
        user: { id: string; name: string; email: string; phone?: string };
      }>('/api/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });

      if (res.success && res.data?.accessToken) {
        setUserSession(res.data.accessToken, res.data.refreshToken, res.data.user);
        router.push('/dashboard');
      } else {
        setError(res.error || 'Invalid email or password.');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-secondary/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-brand shadow-xl shadow-primary/30 mb-4">
            <span className="text-3xl">🛡️</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">SafeSpace</h1>
          <p className="text-xs text-text-secondary mt-1 tracking-wider uppercase font-semibold">
            Your Safety. Your Privacy. Your Freedom.
          </p>
        </div>

        <Card className="bg-bg-surface/90 backdrop-blur-xl border-border shadow-2xl">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-text-primary">Sign In</h2>
            <p className="text-xs text-text-muted mt-0.5">
              Access your personal safety companion and emergency tools
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger flex items-start gap-2">
              <span className="text-sm">⚠️</span>
              <span className="flex-1">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-text-muted cursor-pointer">
                <input type="checkbox" className="rounded border-border text-primary focus:ring-primary" />
                <span>Remember session</span>
              </label>
              <Link
                href="/forgot-password"
                className="text-primary-light hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2"
              size="lg"
              isLoading={isLoading}
            >
              Sign In to SafeSpace
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-border text-center text-xs text-text-muted">
            Don't have an account yet?{' '}
            <Link href="/register" className="text-primary-light font-semibold hover:underline">
              Create an Account
            </Link>
          </div>
        </Card>

        <p className="text-[11px] text-text-muted text-center mt-6">
          🔒 Private & Encrypted. Your identity and safety reports are strictly protected.
        </p>
      </div>
    </div>
  );
}
