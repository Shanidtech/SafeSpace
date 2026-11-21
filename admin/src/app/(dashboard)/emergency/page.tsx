'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Table, Column } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

interface EmergencyAlertRecord {
  id: string;
  status: 'CREATED' | 'SENDING' | 'DELIVERED' | 'FAILED' | 'ACKNOWLEDGED' | 'RESOLVED' | 'CANCELLED';
  latitude: number | null;
  longitude: number | null;
  locationName: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
  locations?: Array<{
    id: string;
    latitude: number;
    longitude: number;
    recordedAt: string;
  }>;
}

export default function EmergencyAlertsPage() {
  const [alerts, setAlerts] = useState<EmergencyAlertRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [selectedAlert, setSelectedAlert] = useState<EmergencyAlertRecord | null>(null);

  const fetchAlerts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const query = new URLSearchParams({
      page: page.toString(),
      limit: '10',
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    });

    const res = await api.get<{ alerts: EmergencyAlertRecord[]; total: number; totalPages: number }>(
      `/api/admin/alerts?${query.toString()}`
    );

    if (res.success && res.data) {
      setAlerts(res.data.alerts);
      setTotalPages(res.data.totalPages || 1);
      setTotalCount(res.data.total || 0);
    } else {
      setError(res.error || 'Failed to fetch emergency alerts');
    }
    setIsLoading(false);
  }, [page, statusFilter]);

  useEffect(() => {
    fetchAlerts();
    // Auto refresh active emergency telemetry every 30 seconds
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  const getStatusBadge = (status: EmergencyAlertRecord['status']) => {
    switch (status) {
      case 'CREATED':
      case 'SENDING':
        return <Badge variant="danger">{status}</Badge>;
      case 'DELIVERED':
      case 'ACKNOWLEDGED':
        return <Badge variant="warning">{status}</Badge>;
      case 'RESOLVED':
        return <Badge variant="success">{status}</Badge>;
      case 'CANCELLED':
        return <Badge variant="default">{status}</Badge>;
      case 'FAILED':
        return <Badge variant="danger">{status}</Badge>;
      default:
        return <Badge variant="default">{status}</Badge>;
    }
  };

  const columns: Column<EmergencyAlertRecord>[] = [
    {
      header: 'Alert ID / User',
      cell: (alert) => (
        <div>
          <p className="font-semibold text-text-primary text-xs">{alert.user?.name || 'Unknown'}</p>
          <p className="text-[10px] font-mono text-text-muted">{alert.id}</p>
        </div>
      ),
    },
    {
      header: 'Alert Status',
      cell: (alert) => getStatusBadge(alert.status),
    },
    {
      header: 'Location / Area',
      cell: (alert) => (
        <div>
          <p className="text-xs text-text-primary">
            {alert.locationName || 'GPS Coordinates Stored'}
          </p>
          {alert.latitude && alert.longitude ? (
            <a
              href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-primary-light hover:underline inline-flex items-center gap-1"
            >
              <span>🌐 Open Map ({alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)})</span>
            </a>
          ) : (
            <span className="text-[10px] text-text-muted">No GPS coordinates</span>
          )}
        </div>
      ),
    },
    {
      header: 'Timestamp',
      cell: (alert) => (
        <div>
          <p className="text-xs text-text-secondary">
            {new Date(alert.createdAt).toLocaleDateString()}
          </p>
          <p className="text-[10px] text-text-muted">
            {new Date(alert.createdAt).toLocaleTimeString()}
          </p>
        </div>
      ),
    },
    {
      header: 'Resolution',
      cell: (alert) => (
        <span className="text-xs text-text-muted">
          {alert.resolvedAt ? new Date(alert.resolvedAt).toLocaleTimeString() : 'In Progress'}
        </span>
      ),
    },
    {
      header: 'Action',
      cell: (alert) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedAlert(alert)}>
          Telemetry Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Active SOS Emergency Monitoring</h1>
          <p className="text-xs text-text-muted mt-0.5">
            Real-time responder telemetry ({totalCount} total alerts on record)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={fetchAlerts} isLoading={isLoading} leftIcon={<span>🔄</span>}>
            Poll Now
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <Card className="p-4 bg-bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted">Status Filter:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="bg-bg-card border border-border text-text-primary text-xs rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="ALL">All Alert States</option>
              <option value="CREATED">Created</option>
              <option value="SENDING">Sending Notifications</option>
              <option value="DELIVERED">Delivered to Contacts</option>
              <option value="ACKNOWLEDGED">Acknowledged</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CANCELLED">Cancelled by User</option>
              <option value="FAILED">Dispatch Failed</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span className="w-2 h-2 rounded-full bg-success animate-ping" />
            <span>Polling every 30s</span>
          </div>
        </div>
      </Card>

      {/* Alerts Table */}
      <Table columns={columns} data={alerts} isLoading={isLoading} emptyMessage="No emergency alerts match the current filter" />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-text-muted">
            Showing Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={!!selectedAlert}
        onClose={() => setSelectedAlert(null)}
        title="Emergency Incident Telemetry"
        description={`Record ID: ${selectedAlert?.id}`}
        size="md"
        footer={
          <Button variant="outline" size="sm" onClick={() => setSelectedAlert(null)}>
            Dismiss
          </Button>
        }
      >
        {selectedAlert && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-lg bg-bg-card border border-border space-y-2">
              <div className="flex justify-between">
                <span className="text-text-muted">User Name:</span>
                <span className="font-semibold text-text-primary">{selectedAlert.user?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">User Contact:</span>
                <span className="text-text-primary">{selectedAlert.user?.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">User Phone:</span>
                <span className="text-text-primary">{selectedAlert.user?.phone || 'None registered'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Current Status:</span>
                {getStatusBadge(selectedAlert.status)}
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Initiation Time:</span>
                <span className="text-text-primary">
                  {new Date(selectedAlert.createdAt).toLocaleString()}
                </span>
              </div>
              {selectedAlert.resolvedAt && (
                <div className="flex justify-between">
                  <span className="text-text-muted">Resolution Time:</span>
                  <span className="text-success font-medium">
                    {new Date(selectedAlert.resolvedAt).toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            <h4 className="font-semibold text-text-primary mt-2">Geospatial Telemetry</h4>
            <div className="p-3.5 rounded-lg bg-bg-card border border-border space-y-2">
              <div className="flex justify-between">
                <span className="text-text-muted">Identified Locality:</span>
                <span className="text-text-primary font-medium">
                  {selectedAlert.locationName || 'Approximate area'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Latitude:</span>
                <span className="font-mono text-text-primary">{selectedAlert.latitude ?? 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Longitude:</span>
                <span className="font-mono text-text-primary">{selectedAlert.longitude ?? 'N/A'}</span>
              </div>
              {selectedAlert.latitude && selectedAlert.longitude && (
                <div className="pt-2">
                  <a
                    href={`https://www.google.com/maps?q=${selectedAlert.latitude},${selectedAlert.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full py-2 text-center rounded-lg bg-primary/20 text-primary-light hover:bg-primary/30 border border-primary/40 transition-colors font-medium"
                  >
                    Launch Satellite Navigation Map
                  </a>
                </div>
              )}
            </div>

            <p className="text-[11px] text-text-muted text-center pt-2">
              Note: Exact personal GPS data is protected and exposed only for authorized emergency monitoring.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
