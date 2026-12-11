'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api';

export type JourneyStatus = 'CREATED' | 'ACTIVE' | 'WARNING' | 'OVERDUE' | 'ESCALATED' | 'ARRIVED' | 'CANCELLED' | 'active' | 'completed' | 'cancelled' | 'overdue';
export type Journey = {
  id: string;
  origin: string;
  destination: string;
  eta: string;
  originName?: string;
  destinationName?: string;
  expectedArrivalAt?: string;
  createdAt?: string;
  contactId: string;
  contactName: string;
  startedAt: string;
  endedAt?: string;
  status: JourneyStatus;
  lastLocation?: { latitude: number; longitude: number; accuracy: number; recordedAt: string };
  notifications?: Array<{ status: string; kind: string; error?: string | null }>;
  trustedContact?: { name: string };
  trustedContactName?: string;
};

type JourneyContextValue = {
  activeJourney: Journey | null;
  journeys: Journey[];
  locationPermission: 'unknown' | 'granted' | 'denied';
  startJourney: (journey: Omit<Journey, 'id' | 'startedAt' | 'status'>) => void;
  finishJourney: () => void;
  cancelJourney: () => void;
  extendJourney: (minutes: number) => void;
};

const STORAGE_KEY = 'safespace_journey_guardian_v1';
const JourneyContext = createContext<JourneyContextValue | null>(null);

function loadJourneys(): Journey[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch { return []; }
}

export function JourneyGuardianProvider({ children }: { children: React.ReactNode }) {
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [ready, setReady] = useState(false);
  const [locationPermission, setLocationPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const watchId = useRef<number | null>(null);
  const lastLocationSentAt = useRef(0);
  const activeJourney = journeys.find((journey) => ['ACTIVE', 'WARNING', 'OVERDUE', 'ESCALATED', 'active', 'overdue'].includes(journey.status)) || null;

  useEffect(() => {
    setJourneys(loadJourneys());
    void api.get<Journey[]>('/api/journeys').then((response) => {
      if (response.success && Array.isArray(response.data)) setJourneys(response.data);
    });
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(journeys));
  }, [journeys, ready]);

  // Zero-grace-period local monitor. This keeps the visible state accurate
  // while the page is open; it cannot provide background execution after the
  // browser is closed, and it intentionally does not send SMS from the UI.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setJourneys((all) => {
        let changed = false;
        const next = all.map((journey) => {
          if (journey.status === 'active' && Number.isFinite(new Date(journey.eta).getTime()) && new Date(journey.eta).getTime() <= now) {
            changed = true;
            return { ...journey, status: 'overdue' as const };
          }
          return journey;
        });
        return changed ? next : all;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!activeJourney) {
      if (watchId.current !== null) navigator.geolocation?.clearWatch(watchId.current);
      watchId.current = null;
      return;
    }
    const eta = new Date(activeJourney.eta).getTime();
    if (Number.isFinite(eta) && eta < Date.now() && activeJourney.status === 'active') {
      setJourneys((all) => all.map((journey) => journey.id === activeJourney.id ? { ...journey, status: 'overdue' } : journey));
    }
    if (!navigator.geolocation) return;
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        setLocationPermission('granted');
        if (Date.now() - lastLocationSentAt.current >= 30_000) {
          lastLocationSentAt.current = Date.now();
          void api.patch(`/api/journeys/${activeJourney.id}/location`, { latitude: position.coords.latitude, longitude: position.coords.longitude });
        }
        setJourneys((all) => all.map((journey) => journey.id === activeJourney.id ? {
          ...journey,
          lastLocation: { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy, recordedAt: new Date().toISOString() },
        } : journey));
      },
      () => setLocationPermission('denied'),
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 }
    );
    return () => { if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current); watchId.current = null; };
  }, [activeJourney?.id, activeJourney?.eta, activeJourney?.status]);

  const startJourney = useCallback(async (details: Omit<Journey, 'id' | 'startedAt' | 'status'>) => {
    const response = await api.post<Journey>('/api/journeys', {
      originName: details.origin,
      destinationName: details.destination,
      expectedArrivalAt: details.eta,
      trustedContactId: details.contactId,
    });
    if (response.success && response.data) setJourneys((all) => [response.data as Journey, ...all.filter((item) => !['ACTIVE', 'WARNING', 'OVERDUE', 'ESCALATED', 'active', 'overdue'].includes(item.status))]);
  }, []);
  const finishJourney = useCallback(async () => { if (!activeJourney) return; const response = await api.post<Journey>(`/api/journeys/${activeJourney.id}/arrive`); if (response.success && response.data) setJourneys((all) => all.map((journey) => journey.id === activeJourney.id ? response.data as Journey : journey)); }, [activeJourney]);
  const cancelJourney = useCallback(async () => { if (!activeJourney) return; const response = await api.post(`/api/journeys/${activeJourney.id}/cancel`); if (response.success) setJourneys((all) => all.map((journey) => journey.id === activeJourney.id ? { ...journey, status: 'CANCELLED', endedAt: new Date().toISOString() } : journey)); }, [activeJourney]);
  const extendJourney = useCallback((minutes: number) => setJourneys((all) => all.map((journey) => {
    if (!['ACTIVE', 'WARNING', 'OVERDUE', 'ESCALATED', 'active', 'overdue'].includes(journey.status)) return journey;
    const eta = new Date(journey.eta).getTime();
    return { ...journey, eta: new Date(Math.max(Date.now(), eta) + minutes * 60_000).toISOString(), status: 'active' };
  })), []);

  const value = useMemo(() => ({ activeJourney, journeys, locationPermission, startJourney, finishJourney, cancelJourney, extendJourney }), [activeJourney, cancelJourney, extendJourney, finishJourney, journeys, locationPermission, startJourney]);
  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>;
}

export function useJourneyGuardian(): JourneyContextValue {
  const context = useContext(JourneyContext);
  if (!context) throw new Error('useJourneyGuardian must be used within JourneyGuardianProvider');
  return context;
}
