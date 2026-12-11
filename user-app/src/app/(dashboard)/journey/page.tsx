'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useJourneyGuardian } from '@/components/safety/JourneyGuardianProvider';

type Contact = { id: string; name: string; relationship?: string };

export default function JourneyGuardianPage() {
  const { activeJourney, journeys, locationPermission, startJourney, finishJourney, cancelJourney, extendJourney } = useJourneyGuardian();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [origin, setOrigin] = useState('Current location');
  const [destination, setDestination] = useState('');
  const [eta, setEta] = useState('');
  const [contactId, setContactId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const defaultEta = new Date(Date.now() + 30 * 60_000);
    defaultEta.setMinutes(defaultEta.getMinutes() - defaultEta.getTimezoneOffset());
    setEta(defaultEta.toISOString().slice(0, 16));
    void api.get<Contact[]>('/api/users/trusted-contacts').then((response) => {
      if (response.success && response.data) {
        setContacts(response.data);
        if (response.data[0]) setContactId(response.data[0].id);
      }
    });
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const selectedContact = contacts.find((contact) => contact.id === contactId);
    if (!destination.trim() || !eta || !selectedContact) {
      setError('Choose a destination, expected arrival time, and trusted contact.');
      return;
    }
    if (new Date(eta).getTime() <= Date.now()) {
      setError('Expected arrival must be in the future.');
      return;
    }
    setError(null);
    startJourney({ origin: origin.trim() || 'Current location', destination: destination.trim(), eta: new Date(eta).toISOString(), contactId, contactName: selectedContact.name });
  };

  const statusVariant = ['OVERDUE', 'ESCALATED', 'overdue'].includes(activeJourney?.status || '') ? 'danger' : 'success';
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-2 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-light">Journey Guardian</p><h1 className="mt-1 text-3xl font-extrabold text-white">A steady check-in for the way home.</h1><p className="mt-2 max-w-2xl text-sm text-text-muted">Route and location monitoring stay in this browser. This release does not automatically message a contact or dispatch an alert when an ETA is missed.</p></div>
        <Badge variant={locationPermission === 'granted' ? 'success' : 'outline'}>{locationPermission === 'granted' ? 'Location monitoring on' : 'Location permission pending'}</Badge>
      </div>

      {activeJourney ? (
        <Card className="border-primary/40 bg-gradient-to-br from-primary/10 to-bg-card p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between"><div><Badge variant={statusVariant}>{['OVERDUE', 'ESCALATED', 'overdue'].includes(activeJourney.status) ? 'Arrival check overdue' : 'Journey in progress'}</Badge><h2 className="mt-3 text-xl font-bold text-white">{activeJourney.originName || activeJourney.origin} <span className="text-text-muted">→</span> {activeJourney.destinationName || activeJourney.destination}</h2><p className="mt-2 text-xs text-text-secondary">Expected arrival {new Date(activeJourney.expectedArrivalAt || activeJourney.eta).toLocaleString()} · Check-in contact: {activeJourney.contactName}</p>{activeJourney.lastLocation && <p className="mt-1 text-[11px] text-text-muted">Last device location captured {new Date(activeJourney.lastLocation.recordedAt).toLocaleTimeString()} (accuracy ±{Math.round(activeJourney.lastLocation.accuracy)}m).</p>}{activeJourney.notifications?.[0] && <p className="mt-2 text-[11px] text-warning">Overdue notification: {activeJourney.notifications[0].status}{activeJourney.notifications[0].error ? ` — ${activeJourney.notifications[0].error}` : ''}</p>}</div><div className="flex flex-wrap gap-2"><Button variant="success" size="sm" onClick={finishJourney}>I arrived safely</Button><Button variant="outline" size="sm" onClick={() => extendJourney(15)}>+15 minutes</Button><Button variant="ghost" size="sm" onClick={cancelJourney}>End tracking</Button></div></div>
          {['OVERDUE', 'ESCALATED', 'overdue'].includes(activeJourney.status) && <div className="mt-5 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-xs text-danger">Your planned arrival time has passed. Check in with your trusted contact, or use the Emergency Center if you need urgent help.</div>}
        </Card>
      ) : (
        <Card className="border-border p-6"><form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}><label className="text-xs text-text-secondary">Starting point<input value={origin} onChange={(event) => setOrigin(event.target.value)} className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-white outline-none focus:border-primary" /></label><label className="text-xs text-text-secondary">Destination<input required value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="e.g. Home, 42 Park Road" className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-white outline-none focus:border-primary" /></label><label className="text-xs text-text-secondary">Expected arrival<input required type="datetime-local" value={eta} onChange={(event) => setEta(event.target.value)} className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-white outline-none focus:border-primary" /></label><label className="text-xs text-text-secondary">Check-in contact<select required value={contactId} onChange={(event) => setContactId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-white outline-none focus:border-primary"><option value="">Select a trusted contact</option>{contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.name}{contact.relationship ? ` — ${contact.relationship}` : ''}</option>)}</select></label>{error && <p className="sm:col-span-2 rounded-xl bg-danger/10 p-3 text-xs text-danger">{error}</p>}{contacts.length === 0 && <p className="sm:col-span-2 text-xs text-warning">Add a trusted contact before starting a journey. <Link href="/contacts" className="underline">Manage contacts</Link></p>}<div className="sm:col-span-2"><Button type="submit" variant="primary" disabled={contacts.length === 0}>Start Journey Guardian</Button></div></form></Card>
      )}

      <Card title="Recent journeys" subtitle="Persisted to your SafeSpace account when the backend is available.">{journeys.length ? <div className="space-y-3">{journeys.slice(0, 5).map((journey) => <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-bg-surface p-3" key={journey.id}><div><p className="text-sm font-semibold text-white">{journey.destinationName || journey.destination}</p><p className="text-xs text-text-muted">{new Date(journey.createdAt || journey.startedAt).toLocaleString()} · {journey.contactName}</p></div><Badge variant={['ARRIVED', 'completed'].includes(journey.status) ? 'success' : ['OVERDUE', 'ESCALATED', 'overdue'].includes(journey.status) ? 'danger' : 'outline'}>{journey.status}</Badge></div>)}</div> : <p className="py-4 text-center text-xs text-text-muted">No journeys have been started on this account.</p>}</Card>
    </div>
  );
}
