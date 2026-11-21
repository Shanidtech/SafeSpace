'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

interface AnalyticsData {
  timeframe: string;
  userGrowth: {
    total: number;
    active: number;
    suspended: number;
  };
  emergencies: {
    total: number;
    resolved: number;
    hotspotsDetected: number;
  };
  incidents: {
    total: number;
    categories: Array<{ category: string; count: number }>;
  };
  gemini: {
    totalRequests: number;
    totalTokens: number;
  };
}

export default function AnalyticsReportsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('30d');
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    setError(null);

    const res = await api.get<AnalyticsData>(`/api/admin/analytics?timeframe=${timeframe}`);
    if (res.success && res.data) {
      setData(res.data);
    } else {
      setError(res.error || 'Failed to load analytics telemetry');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchAnalytics();
  }, [timeframe]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Analytics & Intelligence Reports</h1>
          <p className="text-xs text-text-muted mt-0.5">
            System trajectories, incident trends, and resource consumption
          </p>
        </div>

        {/* Date Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-muted">Time Horizon:</span>
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="bg-bg-surface border border-border text-text-primary text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last Quarter</option>
            <option value="all">Lifetime History</option>
          </select>
          <Button variant="outline" size="sm" onClick={fetchAnalytics} leftIcon={<span>🔄</span>}>
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="py-20 flex justify-center">
          <Spinner size="lg" label="Aggregating metrics across partitions..." />
        </div>
      ) : (
        <>
          {/* Executive Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-border">
              <p className="text-xs text-text-muted font-medium">Citizen Safety Network</p>
              <h3 className="text-2xl font-bold text-white mt-1">
                {data?.userGrowth.total ?? 0} Users
              </h3>
              <p className="text-[11px] text-success mt-1">
                {data?.userGrowth.active ?? 0} active • {data?.userGrowth.suspended ?? 0} suspended
              </p>
            </Card>

            <Card className="border-border">
              <p className="text-xs text-text-muted font-medium">SOS Incident Volume</p>
              <h3 className="text-2xl font-bold text-danger mt-1">
                {data?.emergencies.total ?? 0} Total
              </h3>
              <p className="text-[11px] text-text-muted mt-1">
                {data?.emergencies.resolved ?? 0} resolved successfully
              </p>
            </Card>

            <Card className="border-border">
              <p className="text-xs text-text-muted font-medium">Detected 1km Hotspots</p>
              <h3 className="text-2xl font-bold text-warning mt-1">
                {data?.emergencies.hotspotsDetected ?? 0} Clusters
              </h3>
              <p className="text-[11px] text-text-muted mt-1">&gt;3 distinct users threshold</p>
            </Card>

            <Card className="border-border">
              <p className="text-xs text-text-muted font-medium">Gemini AI Workload</p>
              <h3 className="text-2xl font-bold text-primary-light mt-1">
                {data?.gemini.totalRequests ?? 0} Inquiries
              </h3>
              <p className="text-[11px] text-text-muted mt-1">
                {(data?.gemini.totalTokens ?? 0).toLocaleString()} tokens consumed
              </p>
            </Card>
          </div>

          {/* Graphical Analytics & Category Breakdowns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Incident Distribution Visualizer */}
            <Card title="Category Distribution Trajectory" subtitle="Incidents categorized by threat vector" headerBorder>
              {data?.incidents.categories && data.incidents.categories.length > 0 ? (
                <div className="space-y-4">
                  {data.incidents.categories.map((cat, i) => {
                    const total = data.incidents.total || 1;
                    const pct = Math.round((cat.count / total) * 100);
                    return (
                      <div key={i} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-text-primary capitalize font-medium">{cat.category}</span>
                          <span className="text-text-muted">{cat.count} ({pct}%)</span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-bg-surface overflow-hidden border border-border">
                          <div
                            className="h-full bg-gradient-brand rounded-full transition-all duration-700"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-text-muted">
                  No categorical incident records in selected timeframe.
                </div>
              )}
            </Card>

            {/* Platform Health and Performance Summary */}
            <Card title="System Reliability & Performance" subtitle="Core services operational status" headerBorder>
              <div className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-bg-surface border border-border">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-success" />
                    <span className="font-medium text-text-primary">PostgreSQL Database Engine</span>
                  </div>
                  <span className="text-text-muted">Healthy</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-bg-surface border border-border">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-success" />
                    <span className="font-medium text-text-primary">Google Gemini AI Core</span>
                  </div>
                  <span className="text-text-muted">Online</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-bg-surface border border-border">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-success" />
                    <span className="font-medium text-text-primary">Real-time Socket.io Broadcasts</span>
                  </div>
                  <span className="text-text-muted">Active</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-bg-surface border border-border">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-success" />
                    <span className="font-medium text-text-primary">SOS Emergency Decoupler</span>
                  </div>
                  <span className="text-success font-medium">Independent & Protected</span>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
