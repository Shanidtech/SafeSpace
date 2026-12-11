'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

type Coordinates = { latitude: number; longitude: number; accuracy?: number };
type Place = { display_name: string; lat: string; lon: string; type?: string; category?: string };
type AlertLocation = { id: string; latitude: number | null; longitude: number | null; createdAt: string; status: string; locationName: string | null };

const categories = [
  { key: 'police', label: 'Police stations', icon: '◈' },
  { key: 'hospital', label: 'Hospitals', icon: '+' },
  { key: 'pharmacy', label: 'Pharmacies', icon: '✚' },
  { key: 'fire_station', label: 'Fire stations', icon: '△' },
  { key: 'shelter', label: 'Shelters and help centres', icon: '⌂' },
];

const distanceKm = (a: Coordinates, b: Coordinates) => {
  const earth = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.latitude * Math.PI) / 180) * Math.cos((b.latitude * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return earth * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};

export default function MapViewerPage() {
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locationState, setLocationState] = useState('Requesting location permission…');
  const [places, setPlaces] = useState<Place[]>([]);
  const [incidents, setIncidents] = useState<AlertLocation[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('police');
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [visibleLayers, setVisibleLayers] = useState({ places: true, live: true, incidents: true });

  const locate = () => {
    if (!navigator.geolocation) {
      setLocationState('This browser does not provide GPS.');
      return;
    }
    setLocationState('Requesting a fresh GPS fix…');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy });
        setLocationState(`Live location · ±${Math.round(position.coords.accuracy)} m accuracy`);
      },
      () => setLocationState('Location permission or connectivity is unavailable.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  };

  useEffect(() => {
    locate();
    void api.get<AlertLocation[]>('/api/emergency/alerts').then((response) => {
      if (response.success && Array.isArray(response.data)) setIncidents(response.data);
    });
  }, []);

  const searchPlaces = async () => {
    if (!location) {
      setLocationState('Allow location access before searching nearby places.');
      return;
    }
    setLoadingPlaces(true);
    try {
      const searchTerm = query.trim() || category.replace('_', ' ');
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.search = new URLSearchParams({ q: `${searchTerm} near me`, format: 'jsonv2', limit: '12', addressdetails: '1', bounded: '1', viewbox: `${location.longitude - 0.06},${location.latitude + 0.06},${location.longitude + 0.06},${location.latitude - 0.06}` }).toString();
      const response = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('Place search is unavailable.');
      const results = (await response.json()) as Place[];
      setPlaces(results);
    } catch {
      setPlaces([]);
    } finally {
      setLoadingPlaces(false);
    }
  };

  const nearest = useMemo(() => {
    if (!location || places.length === 0) return null;
    return places.map((place) => ({ place, distance: distanceKm(location, { latitude: Number(place.lat), longitude: Number(place.lon) }) })).sort((a, b) => a.distance - b.distance)[0];
  }, [location, places]);

  const mapUrl = location
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${location.longitude - 0.04}%2C${location.latitude - 0.025}%2C${location.longitude + 0.04}%2C${location.latitude + 0.025}&layer=mapnik&marker=${location.latitude}%2C${location.longitude}`
    : 'https://www.openstreetmap.org/export/embed.html?bbox=77.55%2C12.92%2C77.65%2C13.02&layer=mapnik';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-light">SafeSpace / Map Viewer</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Find a safer next place</h1>
          <p className="mt-2 max-w-2xl text-sm text-text-secondary">Live location, verified provider results, and your own emergency history in one private view.</p>
        </div>
        <Button variant="outline" onClick={locate}>⌖ Refresh location</Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
            <div><p className="text-sm font-semibold text-white">Location map</p><p className="text-xs text-text-muted">OpenStreetMap · no private trail is uploaded by this page</p></div>
            <Badge variant={location ? 'success' : 'warning'}>{location ? 'GPS available' : 'GPS unavailable'}</Badge>
          </div>
          <iframe title="OpenStreetMap location map" className="h-[420px] w-full border-0 bg-bg" src={mapUrl} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4 text-xs text-text-secondary">
            <span>{locationState}</span>
            {location && <a className="text-primary-light hover:underline" href={`https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`} target="_blank" rel="noreferrer">Open full map ↗</a>}
          </div>
        </Card>

        <div className="space-y-5">
          <Card title="Map layers">
            <div className="space-y-2">
              {Object.entries({ places: 'Nearby places', live: 'Live location', incidents: 'My emergency history' }).map(([key, label]) => (
                <label key={key} className="flex min-h-11 items-center justify-between rounded-xl border border-border px-3 text-xs text-text-secondary">
                  {label}<input type="checkbox" checked={visibleLayers[key as keyof typeof visibleLayers]} onChange={() => setVisibleLayers((value) => ({ ...value, [key]: !value[key as keyof typeof value] }))} />
                </label>
              ))}
            </div>
          </Card>
          <Card title="Search nearby places">
            <div className="space-y-3">
              <Input label="Place name (optional)" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. 24 hour pharmacy" />
              <div className="flex flex-wrap gap-2">{categories.map((item) => <button key={item.key} type="button" className={`rounded-xl border px-3 py-2 text-xs transition hover:-translate-y-0.5 ${category === item.key ? 'border-primary bg-primary/15 text-white' : 'border-border text-text-secondary'}`} onClick={() => setCategory(item.key)}>{item.icon} {item.label}</button>)}</div>
              <Button className="w-full" onClick={() => void searchPlaces()} isLoading={loadingPlaces}>Search live results</Button>
              <p className="text-[11px] leading-relaxed text-text-muted">Results come from OpenStreetMap and are not a guarantee that a place is safe, open, or staffed.</p>
            </div>
          </Card>
        </div>
      </div>

      {visibleLayers.places && <Card title="Nearby results">
        {places.length === 0 ? <p className="text-xs text-text-muted">Search for a category to load real places near your current location.</p> : <div className="grid gap-3 md:grid-cols-2">{places.map((place) => { const km = location ? distanceKm(location, { latitude: Number(place.lat), longitude: Number(place.lon) }) : null; return <div key={`${place.lat}-${place.lon}-${place.display_name}`} className="rounded-xl border border-border bg-bg-elevated p-4 transition hover:-translate-y-0.5"><p className="text-sm font-semibold text-white">{place.display_name.split(',')[0]}</p><p className="mt-1 text-xs text-text-secondary">{place.display_name}</p><div className="mt-3 flex items-center justify-between gap-2"><span className="text-[11px] text-text-muted">{km === null ? 'Distance unavailable' : `${km.toFixed(1)} km away`}</span><a className="text-xs text-primary-light hover:underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`}>Navigate ↗</a></div></div>; })}</div>}
        {nearest && <p className="mt-4 rounded-xl border border-success/30 bg-success/10 p-3 text-xs text-success">Nearest result: {nearest.place.display_name.split(',')[0]} · {nearest.distance.toFixed(1)} km</p>}
      </Card>}

      {visibleLayers.incidents && <Card title="My emergency history">
        {incidents.filter((item) => item.latitude !== null && item.longitude !== null).length === 0 ? <p className="text-xs text-text-muted">No location-bearing emergency records are available for this account.</p> : <div className="space-y-2">{incidents.filter((item) => item.latitude !== null && item.longitude !== null).map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated p-3"><div><p className="text-xs font-semibold text-white">{item.locationName || 'Emergency event'}</p><p className="text-[11px] text-text-muted">{new Date(item.createdAt).toLocaleString()} · {item.status}</p></div><a className="text-xs text-primary-light hover:underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`}>Open location ↗</a></div>)}</div>}
      </Card>}
    </div>
  );
}
