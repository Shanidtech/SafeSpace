'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

type Lesson = { id: string; title: string; duration: string; summary: string; action: string; href: string };
const lessons: Lesson[] = [
  { id: 'awareness', title: 'Situational awareness', duration: '4 min', summary: 'Notice exits, people, and changes in a setting without becoming hypervigilant.', action: 'Plan a safer route', href: '/journey' },
  { id: 'boundaries', title: 'Boundaries and verbal exits', duration: '5 min', summary: 'Use direct, calm language and move toward a populated, well-lit place when a situation feels wrong.', action: 'Open Fake Call', href: '/fake-call' },
  { id: 'digital', title: 'Digital privacy basics', duration: '6 min', summary: 'Preserve evidence, tighten account privacy, and identify suspicious links before opening them.', action: 'Open Digital Safety', href: '/safety-tools' },
  { id: 'emergency', title: 'Emergency decision-making', duration: '3 min', summary: 'Know the difference between an urgent safety concern and immediate danger, then choose the fastest reliable action.', action: 'Open Emergency Center', href: '/emergency' },
  { id: 'reporting', title: 'Documenting an incident', duration: '5 min', summary: 'Record dates, locations, witnesses, and unaltered evidence so you can decide later what to share.', action: 'Open Incident Wallet', href: '/incidents' },
];
const STORAGE_KEY = 'safespace_academy_completed_v1';

export default function SelfDefenseAcademyPage() {
  const [completed, setCompleted] = useState<string[]>([]);
  const [openLesson, setOpenLesson] = useState<string | null>(null);
  useEffect(() => { try { const stored = localStorage.getItem(STORAGE_KEY); if (stored) setCompleted(JSON.parse(stored)); } catch { /* Progress is optional. */ } }, []);
  const toggleComplete = (id: string) => setCompleted((current) => { const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]; localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); return next; });
  const progress = Math.round((completed.length / lessons.length) * 100);
  return <div className="mx-auto max-w-5xl space-y-6"><div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-light">Self-Defense Academy</p><h1 className="mt-1 text-3xl font-extrabold text-white">Short lessons for practical safety choices.</h1><p className="mt-2 max-w-2xl text-sm text-text-muted">Educational guidance only—not a substitute for local emergency services, legal guidance, or in-person self-defense instruction.</p></div><div className="w-44"><div className="mb-1 flex justify-between text-[11px] text-text-muted"><span>Local progress</span><span>{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-bg-elevated"><div className="h-full bg-gradient-brand" style={{ width: `${progress}%` }} /></div></div></div><div className="grid gap-4 md:grid-cols-2">{lessons.map((lesson, index) => { const expanded = openLesson === lesson.id; const done = completed.includes(lesson.id); return <Card className={`p-5 transition ${done ? 'border-success/40' : 'border-border'}`} key={lesson.id}><div className="flex items-start justify-between gap-3"><div><p className="text-[11px] font-bold uppercase tracking-wider text-primary-light">Lesson {String(index + 1).padStart(2, '0')}</p><h2 className="mt-1 text-lg font-bold text-white">{lesson.title}</h2></div><Badge variant={done ? 'success' : 'outline'}>{done ? 'Complete' : lesson.duration}</Badge></div><p className="mt-3 text-sm leading-relaxed text-text-secondary">{lesson.summary}</p>{expanded && <div className="mt-4 rounded-xl border border-border bg-bg-surface p-4 text-xs leading-relaxed text-text-muted">Take one small action after this lesson. You control what to do next; this tool does not contact anyone or record a report for you.</div>}<div className="mt-5 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setOpenLesson(expanded ? null : lesson.id)}>{expanded ? 'Hide notes' : 'View lesson notes'}</Button><Link href={lesson.href}><Button size="sm" variant="ghost">{lesson.action}</Button></Link><Button size="sm" variant={done ? 'success' : 'primary'} onClick={() => toggleComplete(lesson.id)}>{done ? 'Completed' : 'Mark complete'}</Button></div></Card>; })}</div><p className="text-center text-xs text-text-muted">Progress is stored only in this browser.</p></div>;
}
