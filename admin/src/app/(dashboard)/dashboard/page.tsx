'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';

interface DashboardStats {
  counts: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    activeAlerts: number;
    totalAlerts: number;
    activeClusters: number;
    totalIncidents: number;
    geminiLiveActive: number;
    geminiRequestsToday: number;
  };
  recentAlerts: Array<{
    id: string;
    status: string;
    locationName: string | null;
    createdAt: string;
    user: { name: string; email: string };
  }>;
  recentUsers: Array<{
    id: string;
    name: string;
    email: string;
    createdAt: string;
    status: string;
  }>;
  geminiStats: {
    totalRequests: number;
    totalInputTokens: number;
    totalOutputTokens: number;
  };
}

interface WidgetConfig {
  id: string;
  title: string;
  enabled: boolean;
  order: number;
}

const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: 'registered_users', title: 'Registered Users', enabled: true, order: 0 },
  { id: 'active_users', title: 'Active Users', enabled: true, order: 1 },
  { id: 'emergency_alerts', title: 'Active SOS Alerts', enabled: true, order: 2 },
  { id: 'hotspots', title: 'Active Hotspots (1km)', enabled: true, order: 3 },
  { id: 'incidents', title: 'Total Incidents', enabled: true, order: 4 },
  { id: 'gemini_usage', title: 'Gemini API Requests', enabled: true, order: 5 },
  { id: 'gemini_tokens', title: 'Gemini Tokens', enabled: true, order: 6 },
  { id: 'live_sessions', title: 'Live Voice Sessions', enabled: true, order: 7 },
  { id: 'recent_alerts_feed', title: 'Live Emergency Feed', enabled: true, order: 8 },
  { id: 'recent_users_feed', title: 'Recent Registrations', enabled: true, order: 9 },
];

export default function OverviewDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [widgets, setWidgets] = useState<WidgetConfig[]>(DEFAULT_WIDGETS);
  const [isCustomizing, setIsCustomizing] = useState(false);

  // Load layout preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('safespace_admin_widgets');
    if (saved) {
      try {
        setWidgets(JSON.parse(saved));
      } catch {
        setWidgets(DEFAULT_WIDGETS);
      }
    }
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    const res = await api.get<DashboardStats>('/api/admin/dashboard');
    if (res.success && res.data) {
      setStats(res.data);
    } else {
      setError(res.error || 'Failed to load dashboard metrics');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const toggleWidget = (id: string) => {
    const updated = widgets.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w));
    setWidgets(updated);
    localStorage.setItem('safespace_admin_widgets', JSON.stringify(updated));
  };

  const moveWidget = (id: string, direction: 'up' | 'down') => {
    const index = widgets.findIndex((w) => w.id === id);
    if (index === -1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= widgets.length) return;

    const newWidgets = [...widgets];
    const [moved] = newWidgets.splice(index, 1);
    newWidgets.splice(targetIndex, 0, moved);

    const reordered = newWidgets.map((w, idx) => ({ ...w, order: idx }));
    setWidgets(reordered);
    localStorage.setItem('safespace_admin_widgets', JSON.stringify(reordered));
  };

  const restoreDefaultLayout = () => {
    setWidgets(DEFAULT_WIDGETS);
    localStorage.removeItem('safespace_admin_widgets');
  };

  const isWidgetVisible = (id: string) => widgets.find((w) => w.id === id)?.enabled ?? true;

  if (isLoading && !stats) {
    return (
      <div className="py-24 flex items-center justify-center">
        <Spinner size="lg" label="Loading real-time telemetry..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Controls: Refresh, Customize Widgets */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">System Telemetry & Controls</h1>
          <p className="text-xs text-text-muted mt-0.5">Real-time status of SafeSpace network</p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCustomizing(!isCustomizing)}
            leftIcon={<span>⚙️</span>}
          >
            {isCustomizing ? 'Done Customizing' : 'Customize Widgets'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={fetchDashboardData}
            isLoading={isLoading}
            leftIcon={<span>🔄</span>}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
          <Button variant="danger" size="sm" onClick={fetchDashboardData}>
            Retry
          </Button>
        </div>
      )}

      {/* Customizer Drawer / Panel */}
      {isCustomizing && (
        <Card className="bg-bg-elevated/70 border-primary/40 shadow-xl">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
            <div>
              <h3 className="text-sm font-semibold text-white">Dashboard Widget Layout Manager</h3>
              <p className="text-xs text-text-muted">Toggle cards visibility or reorder their priority</p>
            </div>
            <Button variant="ghost" size="sm" onClick={restoreDefaultLayout}>
              Reset to Defaults
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {widgets.map((widget, idx) => (
              <div
                key={widget.id}
                className="flex items-center justify-between p-3 rounded-lg bg-bg-surface border border-border"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id={`w-${widget.id}`}
                    checked={widget.enabled}
                    onChange={() => toggleWidget(widget.id)}
                    className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                  />
                  <label htmlFor={`w-${widget.id}`} className="text-xs font-medium text-text-primary cursor-pointer">
                    {widget.title}
                  </label>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    disabled={idx === 0}
                    onClick={() => moveWidget(widget.id, 'up')}
                    className="p-1 text-text-muted hover:text-white disabled:opacity-30 rounded"
                    title="Move up"
                  >
                    ▲
                  </button>
                  <button
                    disabled={idx === widgets.length - 1}
                    onClick={() => moveWidget(widget.id, 'down')}
                    className="p-1 text-text-muted hover:text-white disabled:opacity-30 rounded"
                    title="Move down"
                  >
                    ▼
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Primary KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isWidgetVisible('registered_users') && (
          <Card className="border-border/80 relative overflow-hidden group hover:border-primary/50 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-muted font-medium">Registered Users</p>
                <h3 className="text-2xl font-bold text-white mt-1">
                  {stats?.counts.totalUsers ?? 0}
                </h3>
                <p className="text-[11px] text-text-secondary mt-1">
                  {stats?.counts.suspendedUsers ?? 0} suspended
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-primary/20 text-primary-light flex items-center justify-center text-xl">
                👥
              </div>
            </div>
          </Card>
        )}

        {isWidgetVisible('active_users') && (
          <Card className="border-border/80 relative overflow-hidden group hover:border-success/50 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-muted font-medium">Active Accounts</p>
                <h3 className="text-2xl font-bold text-white mt-1">
                  {stats?.counts.activeUsers ?? 0}
                </h3>
                <p className="text-[11px] text-success mt-1">Operational & Verified</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-success/20 text-success flex items-center justify-center text-xl">
                🟢
              </div>
            </div>
          </Card>
        )}

        {isWidgetVisible('emergency_alerts') && (
          <Card className="border-border/80 relative overflow-hidden group hover:border-danger/50 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-muted font-medium">Active SOS Alerts</p>
                <h3 className="text-2xl font-bold text-danger mt-1">
                  {stats?.counts.activeAlerts ?? 0}
                </h3>
                <p className="text-[11px] text-text-muted mt-1">
                  {stats?.counts.totalAlerts ?? 0} lifetime incidents
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-danger/20 text-danger flex items-center justify-center text-xl animate-pulse">
                🚨
              </div>
            </div>
          </Card>
        )}

        {isWidgetVisible('hotspots') && (
          <Card className="border-border/80 relative overflow-hidden group hover:border-warning/50 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-muted font-medium">Active Hotspots (1km)</p>
                <h3 className="text-2xl font-bold text-warning mt-1">
                  {stats?.counts.activeClusters ?? 0}
                </h3>
                <p className="text-[11px] text-text-muted mt-1">Trigger: &gt;3 distinct users</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-warning/20 text-warning flex items-center justify-center text-xl">
                📍
              </div>
            </div>
          </Card>
        )}

        {isWidgetVisible('incidents') && (
          <Card className="border-border/80 relative overflow-hidden group hover:border-secondary/50 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-muted font-medium">Reported Incidents</p>
                <h3 className="text-2xl font-bold text-white mt-1">
                  {stats?.counts.totalIncidents ?? 0}
                </h3>
                <p className="text-[11px] text-text-muted mt-1">Strictly metadata only</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-secondary/20 text-secondary-light flex items-center justify-center text-xl">
                🛡️
              </div>
            </div>
          </Card>
        )}

        {isWidgetVisible('gemini_usage') && (
          <Card className="border-border/80 relative overflow-hidden group hover:border-primary/50 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-muted font-medium">Gemini AI Requests Today</p>
                <h3 className="text-2xl font-bold text-white mt-1">
                  {stats?.counts.geminiRequestsToday ?? 0}
                </h3>
                <p className="text-[11px] text-primary-light mt-1">Model: gemini-3.8-flash</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-primary/20 text-primary-light flex items-center justify-center text-xl">
                🤖
              </div>
            </div>
          </Card>
        )}

        {isWidgetVisible('gemini_tokens') && (
          <Card className="border-border/80 relative overflow-hidden group hover:border-accent/50 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-muted font-medium">Token Consumption</p>
                <h3 className="text-2xl font-bold text-white mt-1">
                  {(
                    (stats?.geminiStats.totalInputTokens ?? 0) +
                    (stats?.geminiStats.totalOutputTokens ?? 0)
                  ).toLocaleString()}
                </h3>
                <p className="text-[11px] text-text-muted mt-1">
                  In: {(stats?.geminiStats.totalInputTokens ?? 0).toLocaleString()} | Out:{' '}
                  {(stats?.geminiStats.totalOutputTokens ?? 0).toLocaleString()}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-accent/20 text-accent flex items-center justify-center text-xl">
                ⚡
              </div>
            </div>
          </Card>
        )}

        {isWidgetVisible('live_sessions') && (
          <Card className="border-border/80 relative overflow-hidden group hover:border-secondary/50 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-muted font-medium">Gemini Live Sessions</p>
                <h3 className="text-2xl font-bold text-white mt-1">
                  {stats?.counts.geminiLiveActive ?? 0}
                </h3>
                <p className="text-[11px] text-secondary-light mt-1">Bidirectional Voice AI</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-secondary/20 text-secondary-light flex items-center justify-center text-xl">
                🎙️
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Detailed Live Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Emergency Alert Feed */}
        {isWidgetVisible('recent_alerts_feed') && (
          <Card
            title="Live Emergency Alert Feed"
            subtitle="Real-time emergency broadcast log"
            headerBorder
          >
            {stats?.recentAlerts && stats.recentAlerts.length > 0 ? (
              <div className="space-y-3">
                {stats.recentAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-bg-surface border border-border/80 hover:border-danger/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-danger/15 text-danger flex items-center justify-center text-base">
                        🚨
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-text-primary">
                          {alert.user?.name || 'Anonymous User'}
                        </p>
                        <p className="text-[11px] text-text-muted">
                          {alert.locationName || 'Location GPS Shared'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge
                        variant={
                          alert.status === 'CREATED' || alert.status === 'SENDING'
                            ? 'danger'
                            : alert.status === 'RESOLVED'
                            ? 'success'
                            : 'warning'
                        }
                      >
                        {alert.status}
                      </Badge>
                      <p className="text-[10px] text-text-muted mt-1">
                        {new Date(alert.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-text-muted">
                No active emergency alerts recorded.
              </div>
            )}
          </Card>
        )}

        {/* Recent Registrations Feed */}
        {isWidgetVisible('recent_users_feed') && (
          <Card
            title="Recent User Registrations"
            subtitle="Latest members joining SafeSpace"
            headerBorder
          >
            {stats?.recentUsers && stats.recentUsers.length > 0 ? (
              <div className="space-y-3">
                {stats.recentUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-bg-surface border border-border/80 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/15 text-primary-light flex items-center justify-center text-sm font-bold">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{user.name}</p>
                        <p className="text-[11px] text-text-muted">{user.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge
                        variant={
                          user.status === 'ACTIVE'
                            ? 'success'
                            : user.status === 'SUSPENDED'
                            ? 'danger'
                            : 'default'
                        }
                      >
                        {user.status}
                      </Badge>
                      <p className="text-[10px] text-text-muted mt-1">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-text-muted">
                No users registered yet.
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
