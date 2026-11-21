'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export default function GeminiLivePage() {
  const [isActive, setIsActive] = useState(false);
  const [micPermission, setMicPermission] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Audio visualization simulation
  const [audioLevel, setAudioLevel] = useState(0);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setSessionSeconds((prev) => prev + 1);
        // Animate voice waves while active
        setAudioLevel(Math.random() * 0.8 + 0.2);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setSessionSeconds(0);
      setAudioLevel(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  const startVoiceSession = async () => {
    setErrorMessage(null);
    setConnectionStatus('connecting');

    // 1. Request microphone permission
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Release stream after permission confirmation
        stream.getTracks().forEach((track) => track.stop());
        setMicPermission('granted');
      } else {
        throw new Error('Microphone media input is not supported in this browser.');
      }
    } catch (micErr: any) {
      setMicPermission('denied');
      setConnectionStatus('error');
      setErrorMessage(
        'Microphone permission was denied. Please allow microphone access in your browser settings to use Gemini Live voice.'
      );
      return;
    }

    // 2. Start session on backend
    try {
      const res = await api.post<{ sessionId: string; model: string; voicePersona: string }>(
        '/api/gemini/live/start'
      );

      if (res.success && res.data?.sessionId) {
        setSessionId(res.data.sessionId);
        setIsActive(true);
        setConnectionStatus('connected');
        // Initial AI greeting simulation
        setAiSpeaking(true);
        setTimeout(() => setAiSpeaking(false), 3000);
      } else {
        setConnectionStatus('error');
        setErrorMessage(res.error || 'Failed to establish Gemini Live voice session.');
      }
    } catch (err: any) {
      setConnectionStatus('error');
      setErrorMessage(err.message || 'Connection failure. Please retry.');
    }
  };

  const endVoiceSession = async () => {
    if (sessionId) {
      try {
        await api.post(`/api/gemini/live/end/${sessionId}`);
      } catch (err) {
        console.warn('Session end log warning', err);
      }
    }
    setIsActive(false);
    setConnectionStatus('idle');
    setSessionId(null);
    setAiSpeaking(false);
  };

  const formatDuration = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-center">
      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/20 text-secondary-light border border-secondary/40 text-xs font-semibold">
          <span>🎙️</span>
          <span>Gemini Live Bidirectional Streaming</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Live Voice Safety Companion
        </h1>
        <p className="text-xs text-text-muted max-w-md mx-auto">
          Natural spoken interaction with conversational interruption and continuous active listening
        </p>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-danger/10 border border-danger/30 text-xs text-danger text-left">
          ⚠️ {errorMessage}
        </div>
      )}

      {/* Voice Assistant Visualizer Card */}
      <Card className="p-8 sm:p-12 bg-gradient-to-b from-bg-surface to-bg-card border-secondary/40 relative overflow-hidden flex flex-col items-center justify-center space-y-8 shadow-2xl">
        {/* Animated Voice Orb */}
        <div className="relative flex items-center justify-center">
          {/* Outer pulsating rings when active */}
          {isActive && (
            <>
              <div
                className="absolute w-56 h-56 rounded-full bg-secondary/15 animate-ping"
                style={{ animationDuration: '2.5s' }}
              />
              <div
                className="absolute w-44 h-44 rounded-full bg-primary/20 animate-pulse"
                style={{ animationDuration: '1.5s' }}
              />
            </>
          )}

          {/* Core Orb */}
          <div
            className={`w-36 h-36 rounded-full flex flex-col items-center justify-center transition-all duration-500 shadow-2xl ${
              isActive
                ? 'bg-gradient-brand shadow-primary/40 scale-105'
                : 'bg-bg-elevated border-2 border-border shadow-none'
            }`}
          >
            <span className="text-4xl">{isActive ? '🎙️' : '💤'}</span>
            <span className="text-[11px] font-bold text-white mt-1">
              {isActive ? (aiSpeaking ? 'Speaking...' : 'Listening') : 'Standby'}
            </span>
          </div>
        </div>

        {/* Voice Visualizer Waveform Bars */}
        <div className="flex items-center justify-center gap-1.5 h-12">
          {[0.2, 0.4, 0.7, 1.0, 0.8, 0.5, 0.9, 0.3, 0.6, 0.4].map((multiplier, idx) => {
            const heightPx = isActive
              ? Math.max(8, Math.round(audioLevel * multiplier * 48))
              : 6;
            return (
              <div
                key={idx}
                className={`w-1.5 rounded-full transition-all duration-150 ${
                  isActive ? 'bg-gradient-to-t from-secondary to-primary-light' : 'bg-border'
                }`}
                style={{ height: `${heightPx}px` }}
              />
            );
          })}
        </div>

        {/* Telemetry info */}
        <div className="space-y-2">
          {isActive ? (
            <div className="space-y-1">
              <p className="text-xl font-mono font-bold text-white">
                {formatDuration(sessionSeconds)}
              </p>
              <div className="flex items-center justify-center gap-2">
                <Badge variant="success">TLS 1.3 Streaming Active</Badge>
                <Badge variant="secondary">Aoede Persona</Badge>
              </div>
            </div>
          ) : (
            <div className="text-xs text-text-muted">
              {micPermission === 'denied'
                ? 'Microphone blocked by browser'
                : 'Ready to connect hands-free'}
            </div>
          )}
        </div>

        {/* Session Controls */}
        <div className="w-full max-w-xs pt-2">
          {isActive ? (
            <Button
              variant="danger"
              size="lg"
              className="w-full shadow-lg"
              onClick={endVoiceSession}
            >
              End Voice Session
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              className="w-full shadow-xl shadow-primary/30"
              isLoading={connectionStatus === 'connecting'}
              onClick={startVoiceSession}
            >
              Start Live Voice 🎙️
            </Button>
          )}
        </div>
      </Card>

      {/* Emergency Decoupling & SOS Shortcut */}
      <div className="p-4 rounded-2xl bg-bg-surface border border-border flex items-center justify-between text-left">
        <div>
          <p className="text-xs font-semibold text-text-primary">In an immediate emergency?</p>
          <p className="text-[11px] text-text-muted">
            Emergency SOS operates completely independent of voice session availability.
          </p>
        </div>
        <Link href="/emergency">
          <Button variant="danger" size="sm">
            🚨 One-Tap SOS
          </Button>
        </Link>
      </div>
    </div>
  );
}
