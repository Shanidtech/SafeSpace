'use client';

import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { detectEmergencyIntent, detectEmergencyStopIntent } from '@/lib/emergencyDetection';
import { useEmergencyActivation } from '@/components/safety/EmergencyActivationProvider';

export default function GeminiLivePage() {
  const router = useRouter();
  const [isActive, setIsActive] = useState(false);
  const [micPermission, setMicPermission] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [textFallback, setTextFallback] = useState('');
  const [latestTranscript, setLatestTranscript] = useState('');
  const { beginEmergencyCountdown, requestResolution } = useEmergencyActivation();

  // Audio visualization simulation
  const [audioLevel, setAudioLevel] = useState(0);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const liveSessionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const nextPlaybackTimeRef = useRef(0);

  const playAudioChunk = (base64Audio: string, sampleRate = 24000) => {
    try {
      let audioContext = playbackContextRef.current;

      if (!audioContext) {
        audioContext = new AudioContext();
        playbackContextRef.current = audioContext;
      }

      if (audioContext.state === 'suspended') {
        void audioContext.resume();
      }

      const binary = atob(base64Audio);
      const pcmData = new Int16Array(binary.length / 2);

      for (let i = 0; i < pcmData.length; i++) {
        const low = binary.charCodeAt(i * 2);
        const high = binary.charCodeAt(i * 2 + 1);
        pcmData[i] = (high << 8) | low;
      }

      const audioBuffer = audioContext.createBuffer(
        1,
        pcmData.length,
        sampleRate
      );

      const channel = audioBuffer.getChannelData(0);

      for (let i = 0; i < pcmData.length; i++) {
        channel[i] = pcmData[i] / 32768;
      }

      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContext.destination);

      const startTime = Math.max(
        audioContext.currentTime,
        nextPlaybackTimeRef.current
      );

      source.start(startTime);
      nextPlaybackTimeRef.current = startTime + audioBuffer.duration;

      setAiSpeaking(true);

      source.onended = () => {
        if (audioContext.currentTime >= nextPlaybackTimeRef.current - 0.05) {
          setAiSpeaking(false);
        }
      };
    } catch (error) {
      console.error('[Gemini Audio Playback Error]', error);
    }
  };


  const handleLiveMessage = (message: any) => {
    const transcript = message.serverContent?.inputTranscription?.text;
    if (typeof transcript === 'string' && transcript.trim()) {
      setLatestTranscript(transcript.trim());
      if (detectEmergencyStopIntent(transcript).isStop) {
        requestResolution(transcript);
      }
      const detection = detectEmergencyIntent(transcript);
      if (detection.level === 'critical') {
        beginEmergencyCountdown('voice-transcript', transcript);
      }
    }

    const parts = message.serverContent?.modelTurn?.parts;

    if (!Array.isArray(parts)) {
      console.log('[Gemini Live] No model audio parts in this message.');
      return;
    }

    for (const part of parts) {
      console.log('[Gemini Live] Received part:', {
        hasAudio: !!part.inlineData?.data,
        mimeType: part.inlineData?.mimeType,
        audioLength: part.inlineData?.data?.length,
        text: part.text,
      });

      const audioData = part.inlineData;

      if (audioData?.data && audioData?.mimeType?.startsWith('audio/pcm')) {
        playAudioChunk(audioData.data, 24000);
      }
    }
  };
  const connectToGeminiLive = async () => {
    // Get a temporary token from the authenticated backend
    const tokenResponse = await api.post<{
      token: string;
      model: string;
      expiresAt: string;
    }>('/api/gemini/live/token');

    if (!tokenResponse.success || !tokenResponse.data?.token) {
      throw new Error(
        tokenResponse.error || 'Could not obtain Gemini Live token.'
      );
    }

    // Create Gemini client using the temporary token
    const ai = new GoogleGenAI({
      apiKey: tokenResponse.data.token,
      httpOptions: {
        apiVersion: 'v1alpha',
      },
    });

    // Establish the real-time voice connection
    const session = await ai.live.connect({
      model: tokenResponse.data.model,
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
      },
      callbacks: {
        onmessage: handleLiveMessage,

        onerror: (event) => {
          console.error('[Gemini Live Error]', event);
          setErrorMessage('Gemini Live connection encountered an error.');
          setConnectionStatus('error');
        },

        onclose: (event: CloseEvent) => {
          console.error('[Gemini Live] Connection closed:', {
            code: event.code,
            reason: event.reason,
            wasClean: event.wasClean,
          });

          setConnectionStatus('error');
          setErrorMessage(
            `Gemini connection closed (${event.code}): ${event.reason || 'No reason provided'}`
          );
        },
      },
    });

    liveSessionRef.current = session;

    return session;
  };

  const convertAudioToBase64 = (input: Float32Array): string => {
    const buffer = new ArrayBuffer(input.length * 2);
    const view = new DataView(buffer);

    for (let i = 0; i < input.length; i++) {
      const sample = Math.max(-1, Math.min(1, input[i]));

      view.setInt16(
        i * 2,
        sample < 0 ? sample * 0x8000 : sample * 0x7fff,
        true
      );
    }

    const bytes = new Uint8Array(buffer);
    let binary = '';

    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }

    return btoa(binary);
  };


  const startMicrophoneStreaming = async (session: any) => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    mediaStreamRef.current = stream;

    const audioContext = new AudioContext({ sampleRate: 16000 });

    if (audioContext.sampleRate !== 16000) {
      stream.getTracks().forEach((track) => track.stop());
      await audioContext.close();
      throw new Error('Your browser could not provide 16 kHz microphone audio.');
    }

    audioContextRef.current = audioContext;

    const source = audioContext.createMediaStreamSource(stream);
    sourceRef.current = source;

    const processor = audioContext.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    processor.onaudioprocess = (event) => {
      if (!liveSessionRef.current) return;

      const input = event.inputBuffer.getChannelData(0);
      const base64 = convertAudioToBase64(input);

      try {
        session.sendRealtimeInput({
          audio: {
            data: base64,
            mimeType: 'audio/pcm;rate=16000',
          } as any,
        });

        let sum = 0;
        for (let i = 0; i < input.length; i++) {
          sum += input[i] * input[i];
        }

        setAudioLevel(Math.sqrt(sum / input.length));
      } catch (error) {
        console.error('[Microphone Streaming Error]', error);
      }

      // Prevent microphone audio from playing through speakers.
      event.outputBuffer.getChannelData(0).fill(0);
    };

    source.connect(processor);
    processor.connect(audioContext.destination);
  };

  const cleanupLiveResources = async () => {
    // Stop microphone tracks
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;

    // Disconnect audio processing
    processorRef.current?.disconnect();
    processorRef.current = null;

    sourceRef.current?.disconnect();
    sourceRef.current = null;

    // Close microphone audio context
    if (audioContextRef.current) {
      await audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    // Close AI playback context
    if (playbackContextRef.current) {
      await playbackContextRef.current.close().catch(() => {});
      playbackContextRef.current = null;
    }

    // Close Gemini Live connection
    if (liveSessionRef.current) {
      liveSessionRef.current.close();
      liveSessionRef.current = null;
    }

    nextPlaybackTimeRef.current = 0;



    setAiSpeaking(false);
    setAudioLevel(0);
  };


  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setSessionSeconds((prev) => prev + 1);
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
    setMicPermission('prompt');

    let newSessionId: string | null = null;

   try {
    // Activate speaker audio immediately from the Start button click
    let playbackContext = playbackContextRef.current;

    if (!playbackContext || playbackContext.state === 'closed') {
      playbackContext = new AudioContext();
      playbackContextRef.current = playbackContext;
    }

    await playbackContext.resume();


    nextPlaybackTimeRef.current = playbackContext.currentTime;

    console.log('[SafeSpace] Speaker audio context:', playbackContext.state);

    if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is not supported in this browser.');
      }

      // 1. Create the session record in the backend
      const res = await api.post<{
        sessionId: string;
        model: string;
        voicePersona: string;
      }>('/api/gemini/live/start');

      if (!res.success || !res.data?.sessionId) {
        throw new Error(res.error || 'Failed to create voice session.');
      }

      newSessionId = res.data.sessionId;
      setSessionId(newSessionId);

      // 2. Connect to Gemini using the temporary token
      const session = await connectToGeminiLive();

      // 3. Start actual microphone streaming
      await startMicrophoneStreaming(session);
      setMicPermission('granted');

      // 4. Activate the dashboard
      setSessionSeconds(0);
      setIsActive(true);
      setConnectionStatus('connected');

      console.log('[SafeSpace] Gemini Live session connected.');
    } catch (error: any) {
      console.error('[SafeSpace Live Start Error]', error);

      await cleanupLiveResources();

      if (newSessionId) {
        await api.post(`/api/gemini/live/end/${newSessionId}`);
      }

      setSessionId(null);
      setIsActive(false);
      setConnectionStatus('error');

      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        setMicPermission('denied');
        setErrorMessage('Microphone permission denied. Please allow microphone access.');
      } else {
        setErrorMessage(error.message || 'Unable to start Gemini Live. Please try again.');
      }
    }
  };


  const endVoiceSession = async () => {
    const currentSessionId = sessionId;

    try {
      // Stop microphone, audio and Gemini connection
      await cleanupLiveResources();

      // Save session end information in backend
      if (currentSessionId) {
        const response = await api.post(
          `/api/gemini/live/end/${currentSessionId}`
        );

        if (!response.success) {
          console.warn('Session end logging failed:', response.error);
        }
      }
    } catch (error) {
      console.error('[SafeSpace Live End Error]', error);
    } finally {
      setIsActive(false);
      setConnectionStatus('idle');
      setSessionId(null);
      setAiSpeaking(false);
      setAudioLevel(0);
    }
  };

  const formatDuration = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const openTextChat = (event: React.FormEvent) => {
    event.preventDefault();
    const message = textFallback.trim();
    if (!message) return;
    if (detectEmergencyStopIntent(message).isStop) {
      requestResolution(message);
    }
    const detection = detectEmergencyIntent(message);
    if (detection.level === 'critical') {
      beginEmergencyCountdown('typed-message', message);
    }
    router.push(`/chat?q=${encodeURIComponent(message)}`);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-3xl flex-col justify-center space-y-5 text-center">
      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 rounded-full border border-secondary/40 bg-secondary/15 px-3 py-1 text-xs font-semibold text-secondary-light">
          <span className={`h-2 w-2 rounded-full ${connectionStatus === 'connected' ? 'bg-success animate-pulse' : connectionStatus === 'error' ? 'bg-danger' : 'bg-secondary-light'}`} />
          <span>{connectionStatus === 'connected' ? 'Live session active' : 'Gemini Live voice'}</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Talk when you need a steady voice.
        </h1>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-text-muted">
          Start a hands-free Gemini Live session, or use the text fallback when speaking is not an option.
        </p>
      </div>

      {errorMessage && (
        <div aria-live="polite" className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-left text-xs text-danger">
          {errorMessage}
        </div>
      )}

      {latestTranscript && (
        <p aria-live="polite" className="mx-auto max-w-lg text-xs text-text-muted">
          Live transcript: <span className="text-text-secondary">{latestTranscript}</span>
        </p>
      )}

      {/* Voice Assistant Visualizer Card */}
      <Card className="relative flex flex-col items-center justify-center overflow-hidden border-secondary/35 bg-gradient-to-b from-[#171322] via-bg-surface to-bg-card p-8 shadow-2xl sm:p-12">
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl" />
        {/* Animated Voice Orb */}
        <div className="relative flex items-center justify-center">
          {/* Outer pulsating rings when active */}
          {isActive && (
            <>
              <div
                className="absolute h-56 w-56 rounded-full bg-secondary/15 animate-ping"
                style={{ animationDuration: '2.5s' }}
              />
              <div
                className="absolute h-44 w-44 rounded-full bg-primary/20 animate-pulse"
                style={{ animationDuration: '1.5s' }}
              />
            </>
          )}

          {/* Core Orb */}
          <div
            className={`relative h-44 w-44 rounded-full border flex flex-col items-center justify-center transition-all duration-500 shadow-2xl ${
              isActive
                ? 'bg-gradient-brand border-primary-light/50 shadow-primary/40 scale-105'
                : 'bg-bg-elevated border-border shadow-none'
            }`}
          >
            <span className="text-4xl">{isActive ? '✦' : '◌'}</span>
            <span className="mt-2 text-[11px] font-bold text-white">
              {isActive ? (aiSpeaking ? 'Speaking' : 'Listening') : 'Ready'}
            </span>
          </div>
        </div>

        {/* Voice Visualizer Waveform Bars */}
        <div className="relative mt-8 flex h-12 items-center justify-center gap-1.5">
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
        <div className="relative mt-6 space-y-2">
          {isActive ? (
            <div className="space-y-1">
              <p className="text-xl font-mono font-bold text-white">
                {formatDuration(sessionSeconds)}
              </p>
              <div className="flex items-center justify-center gap-2">
                <Badge variant="success">Streaming Active</Badge>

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
        <div className="relative mt-7 w-full max-w-xs">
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

      <form onSubmit={openTextChat} className="flex items-center gap-2 rounded-[1.35rem] border border-white/10 bg-bg-surface/90 p-2 shadow-xl shadow-black/20">
        <button
          aria-label={isActive ? 'End Live Voice' : 'Start Live Voice'}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl transition focus:outline-none focus:ring-2 focus:ring-primary/70 ${isActive ? 'bg-danger/15 text-danger hover:bg-danger/25' : 'bg-primary/15 text-primary-light hover:bg-primary/25'}`}
          disabled={connectionStatus === 'connecting'}
          onClick={isActive ? endVoiceSession : startVoiceSession}
          type="button"
        >
          {isActive ? '■' : '◉'}
        </button>
        <label className="sr-only" htmlFor="live-text-fallback">Message SafeSpace AI</label>
        <input
          className="min-w-0 flex-1 bg-transparent px-1 text-sm text-white outline-none placeholder:text-text-muted"
          id="live-text-fallback"
          onChange={(event) => setTextFallback(event.target.value)}
          placeholder="Type a safety question instead…"
          value={textFallback}
        />
        <button
          aria-label="Send text message"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-brand text-lg text-white shadow-lg shadow-primary/20 transition hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-primary/70 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!textFallback.trim()}
          type="submit"
        >
          ↑
        </button>
      </form>

      {/* Emergency Decoupling & SOS Shortcut */}
      <div className="flex items-center justify-between rounded-2xl border border-border bg-bg-surface p-4 text-left">
        <div>
            <p className="text-xs font-semibold text-text-primary">In an immediate emergency?</p>
          <p className="text-[11px] text-text-muted">
            Emergency SOS operates completely independent of voice session availability.
          </p>
        </div>
        <Link href="/emergency">
          <Button variant="danger" size="sm">
            Open Emergency Center
          </Button>
        </Link>
      </div>
    </div>
  );
}
