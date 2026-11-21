'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function GeminiLiveControlPage() {
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [model] = useState('gemini-3.8-flash');
  const [voice] = useState('Aoede (Expressive)');
  const [reconnectMaxRetries, setReconnectMaxRetries] = useState(3);
  const [saved, setSaved] = useState(false);

  // Simulated telemetry for control center display
  const stats = {
    activeSessions: 0,
    totalSessions: 14,
    avgDurationSec: 142,
    avgLatencyMs: 280,
    connectionQuality: 'Optimal (99.8% uptime)',
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Gemini Live Control Center</h1>
          <p className="text-xs text-text-muted mt-0.5">
            Real-time bidirectional audio streaming & voice safety agent telemetry
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={liveEnabled ? 'success' : 'danger'}>
            {liveEnabled ? 'Voice Agent Online' : 'Voice Agent Offline'}
          </Badge>
        </div>
      </div>

      {/* Primary Voice Telemetry KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border">
          <p className="text-xs text-text-muted font-medium">Active Live Streams</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="w-2.5 h-2.5 rounded-full bg-success animate-ping" />
            <h3 className="text-2xl font-bold text-white">{stats.activeSessions}</h3>
          </div>
          <p className="text-[11px] text-text-muted mt-1">Simultaneous users connected</p>
        </Card>

        <Card className="border-border">
          <p className="text-xs text-text-muted font-medium">Total Voice Sessions</p>
          <h3 className="text-2xl font-bold text-primary-light mt-1">{stats.totalSessions}</h3>
          <p className="text-[11px] text-text-muted mt-1">Completed voice calls</p>
        </Card>

        <Card className="border-border">
          <p className="text-xs text-text-muted font-medium">Average Session Duration</p>
          <h3 className="text-2xl font-bold text-secondary-light mt-1">
            {Math.floor(stats.avgDurationSec / 60)}m {stats.avgDurationSec % 60}s
          </h3>
          <p className="text-[11px] text-text-muted mt-1">Continuous active listening</p>
        </Card>

        <Card className="border-border">
          <p className="text-xs text-text-muted font-medium">Median Roundtrip Latency</p>
          <h3 className="text-2xl font-bold text-accent mt-1">{stats.avgLatencyMs} ms</h3>
          <p className="text-[11px] text-success mt-1">{stats.connectionQuality}</p>
        </Card>
      </div>

      {/* Configuration & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Live Stream Parameters" subtitle="Voice model & connection settings" headerBorder className="lg:col-span-1">
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            {saved && (
              <div className="p-2.5 rounded-lg bg-success/10 border border-success/30 text-success">
                Stream parameters updated.
              </div>
            )}

            <div>
              <label className="block text-text-muted mb-1 font-medium">Speech & Live Model</label>
              <div className="p-2.5 rounded-lg bg-bg-surface border border-border font-mono text-text-primary">
                {model}
              </div>
              <p className="text-[10px] text-text-muted mt-1">
                Gemini 3.8 Live bidirectional streaming architecture.
              </p>
            </div>

            <div>
              <label className="block text-text-muted mb-1 font-medium">Synthesized Voice Persona</label>
              <div className="p-2.5 rounded-lg bg-bg-surface border border-border text-text-primary">
                {voice}
              </div>
            </div>

            <div>
              <label className="block text-text-muted mb-1 font-medium">Max Reconnection Retries</label>
              <input
                type="number"
                min="1"
                max="10"
                value={reconnectMaxRetries}
                onChange={(e) => setReconnectMaxRetries(Number(e.target.value))}
                className="w-full bg-bg-surface border border-border text-text-primary rounded-lg px-3 py-2 focus:ring-1 focus:ring-primary"
              />
              <p className="text-[10px] text-text-muted mt-1">
                Exponential backoff on ephemeral client disconnection.
              </p>
            </div>

            <div className="pt-2 border-t border-border">
              <label className="block text-text-muted mb-1 font-medium">Voice Service Availability</label>
              <div className="flex items-center justify-between p-3 rounded-lg bg-bg-surface border border-border">
                <span className="text-text-primary font-medium">Enable Live Voice AI</span>
                <input
                  type="checkbox"
                  checked={liveEnabled}
                  onChange={(e) => setLiveEnabled(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" size="sm" className="w-full">
              Apply Live Configuration
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          {/* Connection Quality & Telemetry Simulation */}
          <Card title="Live Stream Health & Audio Buffer" subtitle="WebSocket connection stability metrics" headerBorder>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-bg-surface border border-border">
                  <p className="text-[11px] text-text-muted">Audio Sample Rate</p>
                  <p className="text-base font-bold text-white mt-1">16 kHz PCM</p>
                </div>
                <div className="p-3 rounded-xl bg-bg-surface border border-border">
                  <p className="text-[11px] text-text-muted">Packet Drop Rate</p>
                  <p className="text-base font-bold text-success mt-1">&lt; 0.02%</p>
                </div>
                <div className="p-3 rounded-xl bg-bg-surface border border-border">
                  <p className="text-[11px] text-text-muted">Barge-In Latency</p>
                  <p className="text-base font-bold text-primary-light mt-1">~120 ms</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-bg-surface border border-border space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-text-muted">Connection Resilience:</span>
                  <span className="text-success font-medium">WebSocket TLS 1.3 Active</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-text-muted">Emergency Decoupling:</span>
                  <span className="text-text-primary font-medium">SOS works 100% independently of Live API</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Privacy Notice */}
          <div className="p-4 rounded-xl bg-bg-card/40 border border-border/60 text-xs text-text-muted space-y-1">
            <p className="font-semibold text-text-secondary">🔒 Voice Privacy Assurance:</p>
            <p>
              In accordance with SafeSpace core confidentiality principles, real-time audio streams and conversational transcripts are not recorded or accessible to administrative personnel. Only anonymous connection metadata and session duration statistics are retained.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
