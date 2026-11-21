'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { setAdminSession, isAdminAuthenticated } from '@/lib/auth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function AdminLoginPage() {
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [setupKey, setSetupKey] = useState('');
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAdminAuthenticated()) {
      router.push('/dashboard');
    }
    // Check if redirected due to expired session
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('expired')) {
        setError('Your admin session has expired. Please log in again.');
      }
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      if (isSetupMode) {
        // One-time initialization of Super Admin
        if (!setupKey || !password) {
          setError('Setup Key and master password are required.');
          setIsLoading(false);
          return;
        }

        const res = await api.post<{ token: string; message: string }>('/api/admin/setup', {
          setupKey,
          adminPassword: password,
        });

        if (res.success && res.data) {
          setAdminSession(res.data.token);
          setSuccessMsg('Super Admin account provisioned successfully! Redirecting...');
          setTimeout(() => router.push('/dashboard'), 1000);
        } else {
          setError(res.error || 'Setup failed. Please verify your ADMIN_SETUP_KEY.');
        }
      } else {
        // Standard Super Admin login
        if (!password) {
          setError('Password is required.');
          setIsLoading(false);
          return;
        }

        const res = await api.post<{ token: string }>('/api/admin/login', {
          password,
        });

        if (res.success && res.data?.token) {
          setAdminSession(res.data.token);
          router.push('/dashboard');
        } else {
          // If admin not configured, suggest setup mode
          if (res.error?.includes('/setup')) {
            setError('Super Admin has not been provisioned yet. Please switch to Setup Mode.');
            setIsSetupMode(true);
          } else {
            setError(res.error || 'Invalid administrator password.');
          }
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during authentication.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background futuristic glow elements */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-primary/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-secondary/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-brand shadow-lg shadow-primary/30 mb-4">
            <span className="text-3xl">🛡️</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">SafeSpace 2026</h1>
          <p className="text-xs text-text-secondary mt-1 uppercase tracking-widest font-semibold">
            Super Administrator Portal
          </p>
        </div>

        <Card className="bg-bg-surface/90 backdrop-blur-xl border-border/80 shadow-2xl">
          <div className="mb-6 text-center">
            <h2 className="text-lg font-semibold text-text-primary">
              {isSetupMode ? 'Provision Super Admin' : 'Admin Authentication'}
            </h2>
            <p className="text-xs text-text-muted mt-1">
              {isSetupMode
                ? 'One-time initial configuration of master authority'
                : 'Enter your authorized master credentials to proceed'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/30 text-xs text-danger flex items-start gap-2">
              <span className="text-sm">⚠️</span>
              <span className="flex-1">{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-success/10 border border-success/30 text-xs text-success flex items-start gap-2">
              <span className="text-sm">✅</span>
              <span className="flex-1">{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSetupMode && (
              <Input
                label="Master Setup Key (ADMIN_SETUP_KEY)"
                type="password"
                placeholder="Enter deployment setup key"
                value={setupKey}
                onChange={(e) => setSetupKey(e.target.value)}
                required
              />
            )}

            <Input
              label={isSetupMode ? 'Create Master Password' : 'Admin Password'}
              type="password"
              placeholder={isSetupMode ? 'Min 12 characters' : 'Enter administrator password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2"
              size="lg"
              isLoading={isLoading}
            >
              {isSetupMode ? 'Provision & Initialize' : 'Authenticate Master Session'}
            </Button>
          </form>

          {/* Toggle between Login and One-Time Setup */}
          <div className="mt-6 pt-4 border-t border-border text-center">
            <button
              type="button"
              onClick={() => {
                setIsSetupMode(!isSetupMode);
                setError(null);
                setSuccessMsg(null);
              }}
              className="text-xs text-text-muted hover:text-primary-light transition-colors"
            >
              {isSetupMode
                ? 'Already provisioned? Switch to Admin Login'
                : 'First deployment? Initialize Super Admin account'}
            </button>
          </div>
        </Card>

        {/* Security Notice */}
        <p className="text-[11px] text-text-muted text-center mt-6">
          🔒 Protected internal interface. All activities are cryptographically verified.
        </p>
      </div>
    </div>
  );
}
