'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

type CallProfile = { id: string; name: string; relationship: string; message: string };
type CallState = 'setup' | 'countdown' | 'ringing' | 'connected' | 'ended';
const STORAGE_KEY = 'safespace_fake_call_profiles_v1';
const defaults: CallProfile[] = [
  { id: 'mum', name: 'Mum', relationship: 'Family', message: 'Hi — I am outside. Are you ready to head home?' },
  { id: 'roommate', name: 'Roommate', relationship: 'Roommate', message: 'Hey, I need to check something with you. Can you call me back?' },
];

export default function FakeCallPage() {
  const [profiles, setProfiles] = useState<CallProfile[]>(defaults);
  const [selectedId, setSelectedId] = useState(defaults[0].id);
  const [delay, setDelay] = useState(10);
  const [state, setState] = useState<CallState>('setup');
  const [seconds, setSeconds] = useState(0);
  const [draft, setDraft] = useState({ name: '', relationship: '', message: '' });
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const oscillator = useRef<OscillatorNode | null>(null);
  const selected = profiles.find((profile) => profile.id === selectedId) || profiles[0];

  useEffect(() => {
    try { const saved = localStorage.getItem(STORAGE_KEY); if (saved) { const stored = JSON.parse(saved) as CallProfile[]; setProfiles([...defaults, ...stored]); } } catch { /* Local profiles are optional. */ }
  }, []);
  useEffect(() => () => { stopAudioSession(); }, []);

  const stopAudioSession = () => {
    if (oscillator.current) {
      try { oscillator.current.stop(); } catch { /* already stopped */ }
      oscillator.current.disconnect();
      oscillator.current = null;
    }
    if (audioContext.current) {
      void audioContext.current.close().catch(() => undefined);
      audioContext.current = null;
    }
  };
  const playRingtone = () => {
    try {
      stopAudioSession();
      const context = new AudioContext();
      const oscillatorNode = context.createOscillator();
      const gain = context.createGain();
      oscillatorNode.frequency.value = 880;
      gain.gain.value = 0.035;
      oscillatorNode.connect(gain).connect(context.destination);
      oscillatorNode.start();
      audioContext.current = context;
      oscillator.current = oscillatorNode;
      setAudioNotice(null);
    } catch { setAudioNotice('Ringtone could not play in this browser. The visual call screen is still active.'); }
  };
  const startCall = () => {
    if (!selected) return;
    stopAudioSession();
    if (timer.current) window.clearInterval(timer.current);
    setSeconds(delay);
    setState('countdown');
    timer.current = window.setInterval(() => setSeconds((remaining) => {
      if (remaining <= 1) { if (timer.current) window.clearInterval(timer.current); setState('ringing'); playRingtone(); return 0; }
      return remaining - 1;
    }), 1000);
  };
  const answer = () => { stopAudioSession(); setState('connected'); };
  const end = () => { if (timer.current) window.clearInterval(timer.current); timer.current = null; stopAudioSession(); setState('ended'); };
  const saveProfile = () => {
    if (!draft.name.trim()) return;
    const profile = { id: crypto.randomUUID(), name: draft.name.trim(), relationship: draft.relationship.trim() || 'Custom', message: draft.message.trim() || 'Hi, I need to speak with you.' };
    const custom = [...profiles.filter((item) => !defaults.some((base) => base.id === item.id)), profile];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
    setProfiles([...defaults, ...custom]); setSelectedId(profile.id); setDraft({ name: '', relationship: '', message: '' });
  };

  return <div className="mx-auto max-w-4xl space-y-6"><div className="border-b border-border pb-5"><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-light">Exit support</p><h1 className="mt-1 text-3xl font-extrabold text-white">A call screen when you need an excuse to leave.</h1><p className="mt-2 max-w-2xl text-sm text-text-muted">This is a private, local visual and audio simulation. It does not call anyone, send a message, or contact emergency services.</p></div>
    <div className="grid gap-6 lg:grid-cols-[1fr_0.85fr]"><Card className="p-6"><div className="flex items-center justify-between"><h2 className="font-bold text-white">Set up a call</h2><Badge variant="outline">Local only</Badge></div><div className="mt-5 space-y-4"><label className="block text-xs text-text-secondary">Caller<select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} disabled={state !== 'setup' && state !== 'ended'} className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-white outline-none focus:border-primary">{profiles.map((profile) => <option value={profile.id} key={profile.id}>{profile.name} — {profile.relationship}</option>)}</select></label><label className="block text-xs text-text-secondary">Start ringing in<select value={delay} onChange={(event) => setDelay(Number(event.target.value))} className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-white outline-none focus:border-primary">{[5,10,20,30,60].map((value) => <option value={value} key={value}>{value} seconds</option>)}</select></label>{state === 'setup' || state === 'ended' ? <Button onClick={startCall} className="w-full" size="lg">Schedule fake call</Button> : <Button onClick={end} className="w-full" variant="outline">Cancel simulation</Button>}</div><div className="mt-6 border-t border-border pt-5"><p className="text-xs font-semibold text-white">Add a local profile</p><div className="mt-3 grid gap-2 sm:grid-cols-2"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Caller name" className="rounded-xl border border-border bg-bg px-3 py-2 text-xs text-white" /><input value={draft.relationship} onChange={(event) => setDraft({ ...draft, relationship: event.target.value })} placeholder="Relationship" className="rounded-xl border border-border bg-bg px-3 py-2 text-xs text-white" /><input value={draft.message} onChange={(event) => setDraft({ ...draft, message: event.target.value })} placeholder="Short spoken line" className="sm:col-span-2 rounded-xl border border-border bg-bg px-3 py-2 text-xs text-white" /></div><Button className="mt-2" variant="ghost" size="sm" onClick={saveProfile}>Save local profile</Button></div></Card>
      <Card className="flex min-h-[27rem] flex-col items-center justify-center overflow-hidden border-primary/30 bg-gradient-to-b from-[#2b1a43] to-[#09090e] p-8 text-center"><div className="grid h-24 w-24 place-items-center rounded-full bg-primary/25 text-4xl text-primary-light">{state === 'ringing' ? '☎' : state === 'connected' ? '●' : '◌'}</div><p className="mt-6 text-xs uppercase tracking-[0.2em] text-primary-light">{state === 'countdown' ? 'Call scheduled' : state === 'ringing' ? 'Incoming call' : state === 'connected' ? 'Connected simulation' : state === 'ended' ? 'Call ended' : 'Ready'}</p><h2 className="mt-2 text-2xl font-bold text-white">{selected?.name || 'Choose a caller'}</h2><p className="mt-2 max-w-xs text-sm text-text-secondary">{state === 'countdown' ? `Ringing in ${seconds}s` : state === 'ringing' ? 'Tap answer when you are ready.' : state === 'connected' ? selected?.message : 'Set a caller and a delay to begin.'}</p>{state === 'ringing' && <div className="mt-8 flex gap-4"><Button variant="danger" onClick={end}>Decline</Button><Button variant="success" onClick={answer}>Answer</Button></div>}{state === 'connected' && <Button className="mt-8" variant="danger" onClick={end}>End call</Button>}{audioNotice && <p className="mt-5 text-xs text-warning">{audioNotice}</p>}</Card></div></div>;
}
