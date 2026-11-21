'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { setUserSession } from '@/lib/auth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function UserRegisterPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters in length.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.post<{
        accessToken: string;
        refreshToken: string;
        user: { id: string; name: string; email: string; phone?: string };
      }>('/api/auth/register', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone ? phone.trim() : undefined,
      });

      if (res.success && res.data?.accessToken) {
        setUserSession(res.data.accessToken, res.data.refreshToken, res.data.user);
        router.push('/dashboard');
      } else {
        setError(res.error || 'Registration failed. Please check your information.');
      }
    } catch (err: any) {
      setError(err.message || 'Network connection failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 -right-20 w-80 h-80 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -left-20 w-80 h-80 bg-secondary/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-brand shadow-xl shadow-primary/30 mb-3">
            <span className="text-2xl">🛡️</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Join SafeSpace 2026</h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Your private safety network and AI protective companion
          </p>
        </div>

        <Card className="bg-bg-surface/90 backdrop-blur-xl border-border shadow-2xl">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-text-primary">Create Your Account</h2>
            <p className="text-xs text-text-muted mt-0.5">
              Zero public profiles. No public search directory.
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
              label="Full Name / Alias"
              type="text"
              placeholder="e.g. Alex Morgan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Input
              label="Email Address"
              type="email"
              placeholder="alex@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Password (min 8 characters)"
              type="password"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Input
              label="Mobile Number (Optional)"
              type="tel"
              placeholder="+1 (555) 000-0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              helperText="Used for emergency contact SMS verification"
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2"
              size="lg"
              isLoading={isLoading}
            >
              Register & Initialize SafeSpace
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-border text-center text-xs text-text-muted">
            Already have an account?{' '}
            <Link href="/login" className="text-primary-light font-semibold hover:underline">
              Sign In
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
