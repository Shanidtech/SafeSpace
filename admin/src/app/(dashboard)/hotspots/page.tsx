'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Table, Column } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface HotspotRecord {
  id: string;
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  userCount: number;
  locationName: string | null;
  status: 'ACTIVE' | 'RESOLVED';
  detectedAt: string;
  resolvedAt: string | null;
  alerts?: Array<{
    alertId: string;
    alert: {
      id: string;
      userId: string;
      status: string;
      createdAt: string;
    };
  }>;
}

export default function EmergencyHotspotsPage() {
  const [hotspots, setHotspots] = useState<HotspotRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHotspots = async () => {
    setIsLoading(true);
    setError(null);

    const res = await api.get<{ clusters: HotspotRecord[] }>('/api/admin/clusters');
    if (res.success && res.data) {
      setHotspots(res.data.clusters);
    } else {
      setError(res.error || 'Failed to fetch emergency hotspot clusters');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchHotspots();
    const interval = setInterval(fetchHotspots, 45000);
    return () => clearInterval(interval);
  }, []);

  const columns: Column<HotspotRecord>[] = [
    {
      header: 'Location Name',
      cell: (spot) => (
        <div>
          <p className="font-semibold text-text-primary text-xs">
            {spot.locationName || 'Unlabeled Geo-Cluster Area'}
          </p>
          <p className="text-[10px] text-text-muted">
            Approximate Radius: {spot.radiusKm} km
          </p>
        </div>
      ),
    },
    {
      header: 'Distinct User Count',
      cell: (spot) => (
        <div className="flex items-center gap-2">
          <span className="font-bold text-base text-warning">{spot.userCount}</span>
          <span className="text-[10px] text-text-muted">distinct citizens</span>
        </div>
      ),
    },
    {
      header: 'Location Map Link',
      cell: (spot) => (
        <a
          href={`https://www.google.com/maps?q=${spot.centerLat},${spot.centerLon}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-primary-light hover:underline inline-flex items-center gap-1 font-medium"
        >
          <span>📍 View Centroid ({spot.centerLat.toFixed(4)}, {spot.centerLon.toFixed(4)})</span>
        </a>
      ),
    },
    {
      header: 'Detection Time',
      cell: (spot) => (
        <div>
          <p className="text-xs text-text-secondary">
            {new Date(spot.detectedAt).toLocaleDateString()}
          </p>
          <p className="text-[10px] text-text-muted">
            {new Date(spot.detectedAt).toLocaleTimeString()}
          </p>
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (spot) => (
        <Badge variant={spot.status === 'ACTIVE' ? 'danger' : 'success'}>
          {spot.status}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Emergency Hotspot Detection</h1>
          <p className="text-xs text-text-muted mt-0.5">
            1 km spatial radius • Trigger threshold: &gt;3 distinct users (4+ individuals)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={fetchHotspots} isLoading={isLoading} leftIcon={<span>🔄</span>}>
            Scan Clusters
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
          {error}
        </div>
      )}

      {/* Detection Policy Card */}
      <Card className="bg-bg-surface/80 border-border">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <span>🎯</span>
              <span>Algorithmic Spatial Aggregation Engine</span>
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              SafeSpace continuously evaluates active SOS coordinates using the spherical Haversine algorithm. If 4 or more distinct users trigger active emergencies within a 1 kilometre radius, an incident cluster is flagged automatically to prevent duplicate records while preserving individual privacy.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-bg-card border border-border text-center">
              <span className="text-[10px] text-text-muted uppercase block">Threshold</span>
              <span className="text-sm font-bold text-warning">≥ 4 Users</span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-bg-card border border-border text-center">
              <span className="text-[10px] text-text-muted uppercase block">Radius</span>
              <span className="text-sm font-bold text-primary-light">1.0 km</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Hotspots Table */}
      <Table
        columns={columns}
        data={hotspots}
        isLoading={isLoading}
        emptyMessage="No active or historical hotspot clusters detected (Threshold: 4+ distinct users in 1km)"
      />

      {/* Privacy Notice */}
      <div className="p-4 rounded-xl bg-bg-card/40 border border-border/60 text-xs text-text-muted space-y-1">
        <p className="font-semibold text-text-secondary">🔒 Privacy and Civil Safety Notice:</p>
        <p>
          Hotspot detection reveals density indicators solely to coordinate area safety responses. Exact personal residences or trajectory paths remain confidential and are not revealed on administrative map centroids.
        </p>
      </div>
    </div>
  );
}
