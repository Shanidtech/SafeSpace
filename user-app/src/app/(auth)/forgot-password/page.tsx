'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await api.post('/api/auth/forgot-password', {
        email: email.trim().toLowerCase(),
      });

      if (res.success) {
        setSubmitted(true);
      } else {
        setError(res.error || 'Failed to request password reset.');
      }
    } catch (err: any) {
      setError(err.message || 'Request failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <Link href="/login" className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-white mb-4">
            ← Back to Sign In
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-tight">Recover Your Account</h1>
          <p className="text-xs text-text-muted mt-1">
            We will verify your recovery identity to safely restore your access
          </p>
        </div>

        <Card className="bg-bg-surface border-border shadow-2xl">
          {submitted ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 rounded-full bg-success/20 text-success mx-auto flex items-center justify-center text-xl">
                ✉️
              </div>
              <h3 className="text-base font-bold text-white">Recovery Instructions Sent</h3>
              <p className="text-xs text-text-muted leading-relaxed">
                If an account exists for <strong>{email}</strong>, we have dispatched a secure recovery verification link to that address.
              </p>
              <div className="pt-4">
                <Link href="/login">
                  <Button variant="outline" size="sm" className="w-full">
                    Return to Login
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
                  {error}
                </div>
              )}

              <Input
                label="Registered Email Address"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                size="lg"
                isLoading={isLoading}
              >
                Send Recovery Link
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
