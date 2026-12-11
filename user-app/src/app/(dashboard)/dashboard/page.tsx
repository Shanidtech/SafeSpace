'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { getUserData } from '@/lib/auth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';

interface ActiveAlertData {
  id: string;
  status: string;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
}

export default function UserDashboardPage() {
  const router = useRouter();
  const user = getUserData();

  const [activeAlert, setActiveAlert] = useState<ActiveAlertData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [quickQuery, setQuickQuery] = useState('');

  // SOS activation state
  const [isActivatingSOS, setIsActivatingSOS] = useState(false);

  useEffect(() => {
    const checkActiveAlert = async () => {
      const res = await api.get<ActiveAlertData | null>('/api/emergency/active');
      if (res.success && res.data) {
        setActiveAlert(res.data);
      }
      setIsLoading(false);
    };
    checkActiveAlert();
  }, []);

  const handleQuickSOS = async () => {
    setIsActivatingSOS(true);

    let lat: number | null = null;
    let lon: number | null = null;

    // Attempt to obtain geolocation
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 5000,
          });
        });
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
      } catch (locErr) {
        console.warn('Geolocation access declined or timed out', locErr);
      }
    }

    const res = await api.post<{ alertId: string; status: string }>('/api/emergency/alert', {
      latitude: lat,
      longitude: lon,
      locationName: lat && lon ? 'GPS Location Shared' : 'Immediate SOS Triggered',
    });

    if (res.success && res.data) {
      router.push('/emergency');
    } else {
      alert(res.error || 'SOS trigger failed. Please check your network.');
    }
    setIsActivatingSOS(false);
  };

  const handleSendQuickChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuery.trim()) return;
    router.push(`/chat?q=${encodeURIComponent(quickQuery.trim())}`);
  };

  if (isLoading) {
    return (
      <div className="py-24 flex justify-center">
        <Spinner size="lg" label="Synchronizing safety companion..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Active Emergency Status Banner (if currently in SOS) */}
      {activeAlert && (
        <div className="p-4 sm:p-5 rounded-2xl bg-danger/15 border border-danger/40 text-danger flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl shadow-danger/10 animate-pulse">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🚨</span>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base tracking-tight text-white">
                EMERGENCY SOS IS CURRENTLY ACTIVE
              </h3>
              <p className="text-xs text-danger-light">
                Status: {activeAlert.status} • Location coordinates shared with trusted contacts
              </p>
            </div>
          </div>
          <Link href="/emergency">
            <Button variant="danger" size="sm">
              Open Emergency Center →
            </Button>
          </Link>
        </div>
      )}

      {/* Hero Welcome & Safety Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Hello, {user?.name || 'Friend'} 👋
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Your protective perimeter is active. Gemini AI is standing by.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-success animate-ping" />
          <span className="text-xs text-success font-medium">SafeSpace Network Guard Active</span>
        </div>
      </div>

      {/* Large Tactical Emergency SOS Section */}
      <Card className="bg-gradient-to-r from-bg-surface via-bg-card to-danger/10 border-danger/40 p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-danger/20 text-danger border border-danger/40 text-xs font-bold">
              <span>⚡</span>
              <span>Instant High-Priority Action</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              One-Tap Emergency SOS
            </h2>
            <p className="text-xs text-text-muted max-w-lg leading-relaxed">
              Triggers instant broadcast to all verified trusted contacts via Email & Telegram, securely transmits your current GPS coordinates, and alerts responders.
            </p>
          </div>

          <div className="shrink-0">
            <Button
              variant="sos"
              size="xl"
              onClick={handleQuickSOS}
              isLoading={isActivatingSOS}
              className="w-48 h-20 text-xl shadow-2xl"
            >
              🚨 ACTIVATE SOS
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Experience: Gemini AI & Gemini Live Duo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gemini AI Text Safety Companion */}
        <Card className="bg-gradient-to-br from-bg-surface to-bg-card border-primary/40 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-brand flex items-center justify-center text-xl shadow-md shadow-primary/30">
                🤖
              </div>
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">Gemini AI Safety Assistant</h3>
                <p className="text-xs text-text-muted">Specialized stalking & harassment support</p>
              </div>
            </div>
            <Badge variant="primary">gemini-3.8-flash</Badge>
          </div>

          <p className="text-xs text-text-secondary leading-relaxed">
            Ask confidential questions about suspicious behavior, receive immediate safety protocols, or ask for guidance on preserving digital evidence.
          </p>

          <form onSubmit={handleSendQuickChat} className="flex gap-2 pt-2">
            <input
              type="text"
              placeholder="e.g. Someone is repeatedly following me or sending odd messages..."
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              className="flex-1 bg-bg border border-border rounded-xl px-4 py-2.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <Button type="submit" variant="primary" size="md">
              Ask AI →
            </Button>
          </form>

          {/* Quick prompt pills */}
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              'Am I experiencing cyberstalking?',
              'How to preserve screenshot evidence',
              'Personal safety checklist',
            ].map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => router.push(`/chat?q=${encodeURIComponent(prompt)}`)}
                className="text-[11px] px-3 py-1 rounded-full bg-bg-elevated border border-border text-text-secondary hover:text-white hover:border-primary/50 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </Card>

        {/* Gemini Live Voice Interaction */}
        <Card className="bg-gradient-to-br from-bg-surface to-bg-card border-secondary/40 p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-secondary flex items-center justify-center text-xl shadow-md shadow-secondary/30">
                  🎙️
                </div>
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">Gemini Live Voice Companion</h3>
                  <p className="text-xs text-text-muted">Two-way real-time spoken guidance</p>
                </div>
              </div>
              <Badge variant="secondary">Aoede Persona</Badge>
            </div>

            <p className="text-xs text-text-secondary leading-relaxed">
              Connect to an empathetic, hands-free conversational voice assistant while walking home, commuting, or dealing with an uncomfortable situation.
            </p>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-border/80">
            <div className="text-[11px] text-text-muted flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-secondary-light" />
              <span>Continuous voice listening supported</span>
            </div>
            <Link href="/live">
              <Button variant="secondary" size="md">
                Launch Live Voice 🎙️
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* Secondary Protective Features Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/safety-tools">
          <Card className="hover:border-primary/50 transition-all p-5 h-full flex flex-col justify-between group">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-primary/20 text-primary-light flex items-center justify-center text-lg">
                🔍
              </div>
              <h3 className="text-sm font-bold text-white group-hover:text-primary-light transition-colors">
                Digital Threat Tools
              </h3>
              <p className="text-xs text-text-muted leading-relaxed">
                Scan suspicious links for phishing indicators and analyze threatening DMs.
              </p>
            </div>
            <span className="text-xs text-primary-light font-medium pt-3 block">
              Open Tools →
            </span>
          </Card>
        </Link>

        <Link href="/contacts">
          <Card className="hover:border-secondary/50 transition-all p-5 h-full flex flex-col justify-between group">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-secondary/20 text-secondary-light flex items-center justify-center text-lg">
                👥
              </div>
              <h3 className="text-sm font-bold text-white group-hover:text-secondary-light transition-colors">
                Trusted Contacts
              </h3>
              <p className="text-xs text-text-muted leading-relaxed">
                Designate people who receive instant Email and Telegram alerts during an SOS.
              </p>
            </div>
            <span className="text-xs text-secondary-light font-medium pt-3 block">
              Manage Contacts →
            </span>
          </Card>
        </Link>

        <Link href="/incidents">
          <Card className="hover:border-accent/50 transition-all p-5 h-full flex flex-col justify-between group">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-accent/20 text-accent flex items-center justify-center text-lg">
                📁
              </div>
              <h3 className="text-sm font-bold text-white group-hover:text-accent transition-colors">
                Private Incident Vault
              </h3>
              <p className="text-xs text-text-muted leading-relaxed">
                Document dates, times, and attach evidence files securely in your private vault.
              </p>
            </div>
            <span className="text-xs text-accent font-medium pt-3 block">
              View Records →
            </span>
          </Card>
        </Link>
      </div>

      <section className="rounded-2xl border border-primary/25 bg-primary/[0.04] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-light">Plan ahead</p>
            <h2 className="mt-1 text-lg font-bold text-white">Everyday safety shortcuts</h2>
            <p className="mt-1 text-xs text-text-muted">Prepare a monitored journey, a local exit-call simulation, or a short safety lesson.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/journey"><Button size="sm" variant="outline">Journey Guardian</Button></Link>
            <Link href="/fake-call"><Button size="sm" variant="outline">Fake Call</Button></Link>
            <Link href="/academy"><Button size="sm" variant="outline">Safety Academy</Button></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
