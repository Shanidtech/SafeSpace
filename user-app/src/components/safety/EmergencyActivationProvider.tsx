'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

type ActivationSource = 'typed-message' | 'voice-transcript';
type CountdownState = { source: ActivationSource; transcript: string; remaining: number } | null;

type EmergencyActivationContextValue = {
  countdown: CountdownState;
  isActivating: boolean;
  lastError: string | null;
  beginEmergencyCountdown: (source: ActivationSource, transcript: string) => void;
  cancelEmergencyCountdown: () => void;
  activateNow: () => Promise<void>;
  resolutionPending: boolean;
  requestResolution: (transcript: string) => void;
  cancelResolution: () => void;
  confirmResolution: () => Promise<void>;
};

const EmergencyActivationContext = createContext<EmergencyActivationContextValue | null>(null);

async function currentPosition(): Promise<{ latitude: number | null; longitude: number | null }> {
  if (!('geolocation' in navigator)) return { latitude: null, longitude: null };
  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 })
    );
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch {
    return { latitude: null, longitude: null };
  }
}

export function EmergencyActivationProvider({ children }: { children: React.ReactNode }) {
  const [countdown, setCountdown] = useState<CountdownState>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [activeAlertId, setActiveAlertId] = useState<string | null>(null);
  const [resolutionPending, setResolutionPending] = useState(false);
  const activatingRef = useRef(false);

  useEffect(() => {
    void api.get<{ id?: string; alertId?: string } | null>('/api/emergency/active').then((response) => {
      if (response.success && response.data) setActiveAlertId(response.data.id || response.data.alertId || null);
    });
  }, []);

  const cancelEmergencyCountdown = useCallback(() => {
    setCountdown(null);
    setLastError(null);
  }, []);

  const activateNow = useCallback(async () => {
    if (!countdown || activatingRef.current) return;
    activatingRef.current = true;
    setIsActivating(true);
    setLastError(null);

    const position = await currentPosition();
    const message = countdown.transcript.slice(0, 240);
    const result = await api.post('/api/emergency/alert', {
      latitude: position.latitude,
      longitude: position.longitude,
      locationName: message ? `Safety detection: ${message}` : 'Safety detection alert',
    });

    if (result.success) {
      if (result.data && typeof result.data === 'object') {
        const data = result.data as { id?: string; alertId?: string };
        setActiveAlertId(data.id || data.alertId || null);
      }
      setCountdown(null);
    } else {
      setLastError(result.error || 'Emergency alert could not be created. Use the Emergency Center or call local emergency services.');
    }
    activatingRef.current = false;
    setIsActivating(false);
  }, [countdown]);

  const requestResolution = useCallback((_transcript: string) => {
    if (activeAlertId) setResolutionPending(true);
  }, [activeAlertId]);
  const cancelResolution = useCallback(() => setResolutionPending(false), []);
  const confirmResolution = useCallback(async () => {
    if (!activeAlertId) return;
    const result = await api.post(`/api/emergency/alert/${activeAlertId}/resolve`, { notes: 'Resolved by explicit user safety command.' });
    if (result.success) {
      setActiveAlertId(null);
      setResolutionPending(false);
    } else {
      setLastError(result.error || 'The emergency could not be resolved. Keep the alert active and use Emergency Center.');
    }
  }, [activeAlertId]);

  useEffect(() => {
    if (!countdown || isActivating) return;
    if (countdown.remaining <= 0) {
      void activateNow();
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((current) => current ? { ...current, remaining: current.remaining - 1 } : null);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [activateNow, countdown, isActivating]);

  const value = useMemo<EmergencyActivationContextValue>(() => ({
    countdown,
    isActivating,
    lastError,
    beginEmergencyCountdown: (source, transcript) => {
      if (!countdown && !isActivating) {
        setLastError(null);
        setCountdown({ source, transcript, remaining: 5 });
      }
    },
    cancelEmergencyCountdown,
    activateNow,
    resolutionPending,
    requestResolution,
    cancelResolution,
    confirmResolution,
  }), [activateNow, cancelEmergencyCountdown, countdown, isActivating, lastError]);

  return (
    <EmergencyActivationContext.Provider value={value}>
      {children}
      {countdown && (
        <section aria-live="assertive" className="fixed inset-x-3 bottom-24 z-[60] mx-auto max-w-md rounded-3xl border border-danger/60 bg-[#241016]/95 p-5 shadow-2xl shadow-danger/25 backdrop-blur sm:bottom-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-danger">Safety check</p>
          <h2 className="mt-1 text-lg font-extrabold text-white">Emergency alert in {countdown.remaining}s</h2>
          <p className="mt-2 text-xs leading-relaxed text-text-secondary">{isActivating ? 'Creating your emergency alert…' : 'We detected language that may indicate immediate danger. Cancel if this is not an emergency.'}</p>
          {lastError && <p className="mt-3 rounded-xl bg-danger/15 p-3 text-xs text-danger">{lastError}</p>}
          <div className="mt-4 flex gap-2">
            <Button className="flex-1" variant="outline" onClick={cancelEmergencyCountdown} disabled={isActivating}>Cancel</Button>
            <Button className="flex-1" variant="danger" onClick={() => void activateNow()} isLoading={isActivating}>Activate now</Button>
          </div>
          <Link href="/emergency" className="mt-3 block text-center text-xs font-semibold text-primary-light hover:underline">Open Emergency Center</Link>
        </section>
      )}
      {resolutionPending && (
        <section aria-live="assertive" className="fixed inset-x-3 bottom-24 z-[60] mx-auto max-w-md rounded-3xl border border-success/50 bg-[#0d2119]/95 p-5 shadow-2xl backdrop-blur sm:bottom-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-success">Confirm resolution</p>
          <h2 className="mt-1 text-lg font-extrabold text-white">Are you sure you want to resolve this emergency?</h2>
          <p className="mt-2 text-xs text-text-secondary">Only confirm if you are safe. This uses the existing emergency-resolution workflow.</p>
          <div className="mt-4 flex gap-2"><Button className="flex-1" variant="outline" onClick={cancelResolution}>Keep active</Button><Button className="flex-1" variant="success" onClick={() => void confirmResolution()}>Yes, I’m safe</Button></div>
        </section>
      )}
    </EmergencyActivationContext.Provider>
  );
}

export function useEmergencyActivation(): EmergencyActivationContextValue {
  const context = useContext(EmergencyActivationContext);
  if (!context) throw new Error('useEmergencyActivation must be used within EmergencyActivationProvider');
  return context;
}
