'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { RecordingPanel } from '@/components/safety/RecordingPanel';
import { makeEvidenceId, saveLocalEvidence } from '@/lib/evidenceStore';
import { Modal } from '@/components/ui/Modal';

interface ContactDelivery {
  contactName: string;
  emailSent?: boolean;
  telegramSent?: boolean;
  status: string;
}

interface EmergencyAlert {
  id: string;
  status: 'CREATED' | 'NOTIFIED' | 'DISPATCHED' | 'RESOLVED' | 'CANCELLED';
  latitude: number | null;
  longitude: number | null;
  locationName: string | null;
  createdAt: string;
  updatedAt: string;
  deliveries?: ContactDelivery[];
}

export default function EmergencyPage() {
  const [activeAlert, setActiveAlert] = useState<EmergencyAlert | null>(null);
  const [alertHistory, setAlertHistory] = useState<EmergencyAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [customNote, setCustomNote] = useState('');
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [resolveNotes, setResolveNotes] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [geoCoords, setGeoCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Acquire GPS coordinates
  useEffect(() => {
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGeoCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGeoError(null);
        },
        (err) => {
          console.warn('[Geolocation warning]', err.message);
          setGeoError('GPS unavailable. Alert will dispatch with network approximate.');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    }
  }, []);

  useEffect(() => {
    if (!activeAlert || typeof navigator === 'undefined' || !navigator.geolocation) return;
    try {
      const stored = window.localStorage.getItem('safespace-evidence-preferences');
      const preferences = stored ? JSON.parse(stored) as { gpsHistory?: boolean } : null;
      if (preferences?.gpsHistory === false) return;
    } catch {
      // Keep the safety-critical location fallback enabled when preferences cannot be read.
    }

    let lastSavedAt = 0;
    const watchId = navigator.geolocation.watchPosition((position) => {
      if (Date.now() - lastSavedAt < 10000) return;
      lastSavedAt = Date.now();
      const payload = JSON.stringify({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        recordedAt: new Date().toISOString(),
      });
      void saveLocalEvidence({
        id: makeEvidenceId(),
        incidentId: activeAlert.id,
        kind: 'gps',
        status: 'pending',
        name: `gps-${new Date().toISOString()}.json`,
        mimeType: 'application/json',
        size: payload.length,
        createdAt: new Date().toISOString(),
        text: payload,
      });
    }, () => undefined, { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 });

    return () => navigator.geolocation.clearWatch(watchId);
  }, [activeAlert?.id]);

  // Fetch active alert & history
  const loadData = useCallback(async () => {
    try {
      const [activeRes, historyRes] = await Promise.all([
        api.get<EmergencyAlert | null>('/api/emergency/active'),
        api.get<EmergencyAlert[]>('/api/emergency/alerts'),
      ]);

      if (activeRes.success && activeRes.data) {
        setActiveAlert(activeRes.data);
      } else {
        setActiveAlert(null);
      }

      if (historyRes.success && Array.isArray(historyRes.data)) {
        setAlertHistory(historyRes.data);
      }
    } catch (err) {
      console.error('Failed to load emergency data', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 8000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Handle SOS trigger initiation with 5-second countdown guard
  const initiateCountdown = () => {
    if (activeAlert) return;
    setCountdown(5);
  };

  useEffect(() => {
    if (countdown === null) return;

    if (countdown > 0) {
      countdownTimerRef.current = setTimeout(() => {
        setCountdown((prev) => (prev !== null ? prev - 1 : null));
      }, 1000);
    } else if (countdown === 0) {
      executeTriggerSOS();
      setCountdown(null);
    }

    return () => {
      if (countdownTimerRef.current) clearTimeout(countdownTimerRef.current);
    };
  }, [countdown]);

  const abortCountdown = () => {
    if (countdownTimerRef.current) clearTimeout(countdownTimerRef.current);
    setCountdown(null);
  };

  const executeTriggerSOS = async () => {
    setActionLoading(true);
    try {
      const payload = {
        latitude: geoCoords?.lat || null,
        longitude: geoCoords?.lng || null,
        locationName: customNote || (geoCoords ? `GPS ${geoCoords.lat.toFixed(4)}, ${geoCoords.lng.toFixed(4)}` : 'Manual SOS Trigger'),
      };

      const res = await api.post<EmergencyAlert>('/api/emergency/alert', payload);
      if (res.success && res.data) {
        setActiveAlert(res.data);
        setCustomNote('');
        await loadData();
      } else {
        alert(res.error || 'Failed to dispatch emergency alert');
      }
    } catch (err: any) {
      alert(err.message || 'Emergency trigger network failure');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolveAlert = async () => {
    if (!activeAlert) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/api/emergency/alert/${activeAlert.id}/resolve`, {
        notes: resolveNotes || 'User resolved emergency safely',
      });
      if (res.success) {
        setResolveModalOpen(false);
        setResolveNotes('');
        await loadData();
      } else {
        alert(res.error || 'Failed to resolve alert');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to resolve alert');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelAlert = async () => {
    if (!activeAlert) return;
    setActionLoading(true);
    try {
      const res = await api.delete(`/api/emergency/alert/${activeAlert.id}`);
      if (res.success) {
        setCancelModalOpen(false);
        setCancelReason('');
        await loadData();
      } else {
        alert(res.error || 'Failed to cancel alert');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to cancel alert');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Spinner size="lg" label="Connecting to Emergency Command Center..." />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">🚨</span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Emergency SOS Center</h1>
            <Badge variant="outline">24/7 Decoupled Dispatch</Badge>
          </div>
          <p className="text-sm text-text-secondary">
            Instantly dispatches your GPS location and emergency message to your trusted contacts via Email and Telegram.
          </p>
        </div>

        {activeAlert ? (
          <Badge variant="danger" className="animate-pulse px-3 py-1 text-sm font-bold">
            🚨 ACTIVE ALERT LIVE
          </Badge>
        ) : (
          <Badge variant="success" className="px-3 py-1 text-xs">
            🛡️ Systems Ready
          </Badge>
        )}
      </div>

      {/* Countdown overlay banner */}
      {countdown !== null && (
        <div className="p-6 rounded-2xl bg-danger/10 border-2 border-danger text-center animate-bounce shadow-2xl">
          <p className="text-sm uppercase tracking-widest text-danger font-bold mb-2">
            Dispatches Emergency SOS in
          </p>
          <div className="text-6xl font-black text-danger mb-4">{countdown}</div>
          <p className="text-xs text-text-secondary mb-4">
            Alert will notify your trusted contacts immediately. Press Abort if triggered by accident.
          </p>
          <Button variant="danger" size="lg" onClick={abortCountdown}>
            🛑 Cancel / Abort Alert
          </Button>
        </div>
      )}

      {/* ACTIVE EMERGENCY MONITORING CARD */}
      {activeAlert && (
        <Card className="border-danger/60 bg-danger/5 shadow-2xl shadow-danger/20">
          <div className="p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-3 h-3 rounded-full bg-danger animate-ping" />
                  <h2 className="text-lg font-bold text-white">Emergency Broadcast Active</h2>
                </div>
                <p className="text-xs text-text-secondary">
                  Started on {new Date(activeAlert.createdAt).toLocaleString()} • ID: {activeAlert.id}
                </p>
              </div>
              <Badge variant="danger">{activeAlert.status}</Badge>
            </div>

            {/* GPS & Location Status */}
            <div className="p-4 rounded-xl bg-bg-elevated border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-text-muted uppercase font-semibold">Reported Location</p>
                <p className="text-sm font-medium text-white mt-0.5">
                  {activeAlert.locationName || 'GPS Location Locked'}
                </p>
                {activeAlert.latitude && activeAlert.longitude && (
                  <p className="text-xs text-text-secondary mt-0.5">
                    Coordinates: {activeAlert.latitude.toFixed(5)}, {activeAlert.longitude.toFixed(5)}
                  </p>
                )}
              </div>
              {activeAlert.latitude && activeAlert.longitude && (
                <a
                  href={`https://maps.google.com/?q=${activeAlert.latitude},${activeAlert.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-primary/20 text-primary-light hover:bg-primary/30 border border-primary/40 text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-center"
                >
                  📍 Open Live Map ↗
                </a>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                variant="success"
                onClick={() => setResolveModalOpen(true)}
                isLoading={actionLoading}
              >
                ✅ Mark as Safe & Resolved
              </Button>
              <Button
                variant="outline"
                onClick={() => setCancelModalOpen(true)}
                isLoading={actionLoading}
              >
                ⚠️ Cancel False Alarm
              </Button>
            </div>
          </div>
        </Card>
      )}

      {activeAlert && <RecordingPanel incidentId={activeAlert.id} emergency autoStart />}

      {/* SOS TRIGGER SECTION (When No Active Alert) */}
      {!activeAlert && countdown === null && (
        <Card className="text-center p-8 bg-gradient-to-b from-bg-card to-bg-surface border-border">
          <div className="max-w-md mx-auto space-y-6">
            <div className="relative inline-block">
              <button
                type="button"
                onClick={initiateCountdown}
                className="w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-gradient-to-tr from-danger to-primary text-white font-extrabold text-2xl shadow-2xl shadow-danger/40 border-4 border-danger/60 hover:scale-105 active:scale-95 transition-all flex flex-col items-center justify-center gap-1 mx-auto cursor-pointer"
              >
                <span className="text-4xl">🚨</span>
                <span className="tracking-wider">ONE-TAP SOS</span>
                <span className="text-[10px] font-normal opacity-80 uppercase tracking-widest">
                  Press to Dispatch
                </span>
              </button>
            </div>

            <div>
              <p className="text-sm font-semibold text-white">Need immediate assistance?</p>
              <p className="text-xs text-text-secondary mt-1">
                Tapping the button starts a 5-second countdown to prevent accidents, then broadcasts your live location to all trusted contacts.
              </p>
            </div>

            {geoError && (
              <p className="text-xs text-warning bg-warning/10 p-2.5 rounded-lg border border-warning/20">
                {geoError}
              </p>
            )}

            <div className="text-left bg-bg-elevated p-4 rounded-xl border border-border">
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Optional Emergency Message / Note (Visible to Contacts)
              </label>
              <input
                type="text"
                placeholder="e.g. Someone is following me / Need ride immediately"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </Card>
      )}

      {/* ALERT HISTORY */}
      <Card title="Past Emergency Incidents">
        {alertHistory.length === 0 ? (
          <div className="text-center py-8 text-text-muted text-xs">
            No previous emergency dispatches recorded. Your account is clear.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {alertHistory.map((item) => (
              <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-white">
                      {item.locationName || 'Emergency Alert'}
                    </p>
                    <Badge
                      variant={
                        item.status === 'RESOLVED'
                          ? 'success'
                          : item.status === 'CANCELLED'
                          ? 'outline'
                          : 'danger'
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    {new Date(item.createdAt).toLocaleString()}
                    {item.latitude && item.longitude && (
                      <span className="ml-2 text-text-secondary">
                        ({item.latitude.toFixed(4)}, {item.longitude.toFixed(4)})
                      </span>
                    )}
                  </p>
                </div>
                {item.latitude && item.longitude && (
                  <a
                    href={`https://maps.google.com/?q=${item.latitude},${item.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary-light hover:underline shrink-0"
                  >
                    View Map ↗
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* RESOLVE MODAL */}
      <Modal
        isOpen={resolveModalOpen}
        onClose={() => setResolveModalOpen(false)}
        title="Resolve Emergency Alert"
      >
        <div className="space-y-4">
          <p className="text-xs text-text-secondary">
            Confirming you are now safe. An update will be recorded and the active alert will be marked resolved.
          </p>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Resolution Note (Optional)
            </label>
            <textarea
              rows={3}
              className="w-full bg-bg border border-border rounded-xl p-3 text-xs text-white focus:outline-none focus:border-success"
              placeholder="e.g. Reached home safely / Police arrived"
              value={resolveNotes}
              onChange={(e) => setResolveNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" size="sm" onClick={() => setResolveModalOpen(false)}>
              Back
            </Button>
            <Button
              variant="success"
              size="sm"
              onClick={handleResolveAlert}
              isLoading={actionLoading}
            >
              Confirm I Am Safe
            </Button>
          </div>
        </div>
      </Modal>

      {/* CANCEL FALSE ALARM MODAL */}
      <Modal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="Cancel False Alarm"
      >
        <div className="space-y-4">
          <p className="text-xs text-text-secondary">
            If this SOS was triggered accidentally, confirm cancellation below.
          </p>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Cancellation Reason
            </label>
            <input
              type="text"
              className="w-full bg-bg border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-danger"
              placeholder="e.g. Accidental press / Pocket dial"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" size="sm" onClick={() => setCancelModalOpen(false)}>
              Keep Active
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleCancelAlert}
              isLoading={actionLoading}
            >
              Cancel False Alarm
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
