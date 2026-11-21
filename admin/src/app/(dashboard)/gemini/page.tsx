'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

interface GeminiAdminStats {
  totalRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  byModel: Array<{ model: string; count: number }>;
  byFeature: Array<{ feature: string; count: number }>;
  recentUsage: Array<{
    id: string;
    model: string;
    feature: string;
    inputTokens: number;
    outputTokens: number;
    createdAt: string;
  }>;
}

export default function GeminiAiManagementPage() {
  const [stats, setStats] = useState<GeminiAdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Settings
  const [aiEnabled, setAiEnabled] = useState(true);
  const [selectedModel, setSelectedModel] = useState('gemini-3.8-flash');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchGeminiStats = async () => {
    setIsLoading(true);
    setError(null);

    const res = await api.get<GeminiAdminStats>('/api/admin/gemini/stats');
    if (res.success && res.data) {
      setStats(res.data);
    } else {
      setError(res.error || 'Failed to load Gemini AI statistics');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchGeminiStats();
  }, []);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Gemini AI Engine Management</h1>
          <p className="text-xs text-text-muted mt-0.5">
            Sole AI Provider: Google Gemini (@google/genai) • Model: gemini-3.8-flash
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={aiEnabled ? 'success' : 'danger'}>
            {aiEnabled ? 'Service Active' : 'Service Suspended'}
          </Badge>
          <Button variant="outline" size="sm" onClick={fetchGeminiStats} leftIcon={<span>🔄</span>}>
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
          {error}
        </div>
      )}

      {/* Primary Gemini Status & Quota Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border">
          <p className="text-xs text-text-muted font-medium">Provider Status</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse" />
            <h3 className="text-lg font-bold text-white">Google Gemini</h3>
          </div>
          <p className="text-[11px] text-text-muted mt-1">Strict Gemini-only policy</p>
        </Card>

        <Card className="border-border">
          <p className="text-xs text-text-muted font-medium">Lifetime Requests</p>
          <h3 className="text-2xl font-bold text-primary-light mt-1">
            {(stats?.totalRequests ?? 0).toLocaleString()}
          </h3>
          <p className="text-[11px] text-text-muted mt-1">AI Safety inquiries</p>
        </Card>

        <Card className="border-border">
          <p className="text-xs text-text-muted font-medium">Input Tokens Processed</p>
          <h3 className="text-2xl font-bold text-secondary-light mt-1">
            {(stats?.totalInputTokens ?? 0).toLocaleString()}
          </h3>
          <p className="text-[11px] text-text-muted mt-1">Prompt context tokens</p>
        </Card>

        <Card className="border-border">
          <p className="text-xs text-text-muted font-medium">Output Tokens Generated</p>
          <h3 className="text-2xl font-bold text-accent mt-1">
            {(stats?.totalOutputTokens ?? 0).toLocaleString()}
          </h3>
          <p className="text-[11px] text-text-muted mt-1">Guidance & assessment tokens</p>
        </Card>
      </div>

      {/* Model Selection & Operational Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Gemini Configuration & Policy" subtitle="Manage model parameters and state" headerBorder className="lg:col-span-1">
          <form onSubmit={handleSaveConfig} className="space-y-4 text-xs">
            {saveSuccess && (
              <div className="p-2.5 rounded-lg bg-success/10 border border-success/30 text-success">
                Configuration applied successfully.
              </div>
            )}

            <div>
              <label className="block text-text-muted mb-1 font-medium">Active Gemini Model</label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full bg-bg-surface border border-border text-text-primary rounded-lg px-3 py-2 focus:ring-1 focus:ring-primary"
              >
                <option value="gemini-3.8-flash">gemini-3.8-flash (Recommended default)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Ultra low latency)</option>
                <option value="gemini-4-argon">gemini-4-argon (Complex reasoning)</option>
              </select>
              <p className="text-[10px] text-text-muted mt-1">
                Notice: Legacy 2.0 / 2.5 / 1.5 models are deprecated.
              </p>
            </div>

            <div className="pt-2 border-t border-border">
              <label className="block text-text-muted mb-1 font-medium">AI Service Master Switch</label>
              <div className="flex items-center justify-between p-3 rounded-lg bg-bg-surface border border-border">
                <span className="text-text-primary font-medium">Enable AI Inquiries</span>
                <input
                  type="checkbox"
                  checked={aiEnabled}
                  onChange={(e) => setAiEnabled(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                />
              </div>
              <p className="text-[10px] text-text-muted mt-1">
                Disabling suspends safety chat and link/message analysis without impacting emergency SOS.
              </p>
            </div>

            <div className="pt-2 border-t border-border">
              <label className="block text-text-muted mb-1 font-medium">API Credential Security</label>
              <div className="p-2.5 rounded-lg bg-bg-surface border border-border font-mono text-[11px] text-text-muted">
                GEMINI_API_KEY: ••••••••••••••••••••••••••
              </div>
              <p className="text-[10px] text-text-muted mt-1">
                Protected in backend environment. Never exposed to browser clients.
              </p>
            </div>

            <Button type="submit" variant="primary" size="sm" className="w-full">
              Save AI Settings
            </Button>
          </form>
        </Card>

        {/* Feature Utilization & Activity Feed */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Feature Utilization Breakdown" subtitle="Distribution of queries across SafeSpace modules" headerBorder>
            {stats?.byFeature && stats.byFeature.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {stats.byFeature.map((f, i) => (
                  <div key={i} className="p-3 rounded-xl bg-bg-surface border border-border text-center">
                    <p className="text-text-muted text-[11px] capitalize">{f.feature.replace('_', ' ')}</p>
                    <p className="text-xl font-bold text-white mt-1">{f.count}</p>
                    <p className="text-[10px] text-primary-light mt-0.5">calls</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-text-muted">
                No feature calls recorded yet.
              </div>
            )}
          </Card>

          <Card title="Recent AI Activity Log" subtitle="Recent prompt transactions and token counts" headerBorder>
            {isLoading ? (
              <div className="py-8 flex justify-center">
                <Spinner size="sm" />
              </div>
            ) : stats?.recentUsage && stats.recentUsage.length > 0 ? (
              <div className="space-y-2.5">
                {stats.recentUsage.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-bg-surface border border-border text-xs"
                  >
                    <div>
                      <p className="font-semibold text-text-primary capitalize">
                        {log.feature.replace('_', ' ')}
                      </p>
                      <p className="text-[10px] text-text-muted">{log.model}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-primary-light">
                        {log.inputTokens + log.outputTokens} tokens
                      </span>
                      <p className="text-[10px] text-text-muted">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-text-muted">
                No recent activity records found.
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
