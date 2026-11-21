'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

interface IncidentStatsResponse {
  totalIncidents: number;
  byCategory: Array<{ category: string; count: number }>;
  recentTrends: Array<{ date: string; count: number }>;
}

export default function IncidentMonitoringPage() {
  const [stats, setStats] = useState<IncidentStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIncidentStats = async () => {
    setIsLoading(true);
    setError(null);

    const res = await api.get<IncidentStatsResponse>('/api/admin/incidents/stats');
    if (res.success && res.data) {
      setStats(res.data);
    } else {
      setError(res.error || 'Failed to fetch incident statistics');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchIncidentStats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Incident Reports Monitoring</h1>
          <p className="text-xs text-text-muted mt-0.5">
            Aggregated metadata and category distribution (Strictly Monitoring-Only)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchIncidentStats} leftIcon={<span>🔄</span>}>
            Refresh Statistics
          </Button>
        </div>
      </div>

      {/* Zero Evidence Access Mandatory Policy Banner */}
      <div className="p-4 rounded-xl bg-primary/10 border border-primary/30 flex items-start gap-3">
        <span className="text-xl">🛡️</span>
        <div>
          <h3 className="text-xs font-semibold text-primary-light">Administrative Privacy Safeguard Active</h3>
          <p className="text-[11px] text-text-muted mt-0.5 leading-relaxed">
            Per SafeSpace architectural requirements, administrator accounts are restricted to <strong>monitoring aggregate trends and category counts only</strong>. Private user incident narratives, audio recordings, images, video evidence, and downloaded case files are strictly encrypted and invisible to administrators.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="py-20 flex justify-center">
          <Spinner size="lg" label="Computing incident analytics..." />
        </div>
      ) : (
        <>
          {/* Key Metric Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-border">
              <p className="text-xs text-text-muted font-medium">Total Documented Incidents</p>
              <h3 className="text-3xl font-bold text-white mt-1">
                {stats?.totalIncidents ?? 0}
              </h3>
              <p className="text-[11px] text-text-muted mt-1">Across all user accounts</p>
            </Card>

            <Card className="border-border">
              <p className="text-xs text-text-muted font-medium">Active Categories</p>
              <h3 className="text-3xl font-bold text-primary-light mt-1">
                {stats?.byCategory.length ?? 0}
              </h3>
              <p className="text-[11px] text-text-muted mt-1">Discrete classifications</p>
            </Card>

            <Card className="border-border">
              <p className="text-xs text-text-muted font-medium">30-Day Activity Vector</p>
              <h3 className="text-3xl font-bold text-secondary-light mt-1">
                {stats?.recentTrends.reduce((acc, curr) => acc + curr.count, 0) ?? 0}
              </h3>
              <p className="text-[11px] text-text-muted mt-1">Submissions past month</p>
            </Card>
          </div>

          {/* Breakdown by Category & Incident Trends */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Breakdown */}
            <Card title="Incident Category Breakdown" subtitle="Distribution of safety reports" headerBorder>
              {stats?.byCategory && stats.byCategory.length > 0 ? (
                <div className="space-y-3">
                  {stats.byCategory.map((cat, idx) => {
                    const total = stats.totalIncidents || 1;
                    const percent = Math.round((cat.count / total) * 100);
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-text-primary capitalize">{cat.category}</span>
                          <span className="text-text-muted">
                            {cat.count} reports ({percent}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-bg-surface overflow-hidden border border-border/50">
                          <div
                            className="h-full rounded-full bg-gradient-brand transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-text-muted">
                  No categorized incident records yet.
                </div>
              )}
            </Card>

            {/* Recent Trends */}
            <Card title="Recent Incident Timeline" subtitle="Daily submission distribution" headerBorder>
              {stats?.recentTrends && stats.recentTrends.length > 0 ? (
                <div className="space-y-3">
                  {stats.recentTrends.map((trend, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-xl bg-bg-surface border border-border/70"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base">📅</span>
                        <span className="text-xs text-text-primary font-medium">{trend.date}</span>
                      </div>
                      <Badge variant="primary">{trend.count} reports</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-text-muted">
                  No recent incident activity recorded.
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
