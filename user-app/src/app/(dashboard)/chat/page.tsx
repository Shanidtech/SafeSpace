'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { detectEmergencyIntent, detectEmergencyStopIntent } from '@/lib/emergencyDetection';
import { useEmergencyActivation } from '@/components/safety/EmergencyActivationProvider';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

const DEFAULT_SUGGESTIONS = [
  'How do I know if I am being stalked?',
  'What should I do if someone is sending unwanted messages?',
  'How do I securely preserve digital screenshot evidence?',
  'Tips for staying safe while commuting alone at night',
];

export default function GeminiChatPage() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: "Hello, I am SafeSpace AI. I am here to provide confidential, supportive personal safety guidance, stalking & harassment assistance, and digital privacy advice.\n\nIf you are in immediate physical danger, please activate Emergency SOS or call local emergency services immediately. How can I help you today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingSafetyCheck, setPendingSafetyCheck] = useState<string | null>(null);
  const { beginEmergencyCountdown, requestResolution } = useEmergencyActivation();

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Handle auto-query from searchParams if navigated from dashboard
  const hasTriggeredRef = useRef(false);
  useEffect(() => {
    if (initialQuery && !hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
      sendMessage(initialQuery);
    }
  }, [initialQuery]);

  const sendMessage = async (textToSend: string, skipSafetyCheck = false) => {
    if (!textToSend.trim() || isLoading) return;

    if (!skipSafetyCheck) {
      if (detectEmergencyStopIntent(textToSend).isStop) {
        requestResolution(textToSend.trim());
        return;
      }
      const detection = detectEmergencyIntent(textToSend);
      if (detection.level === 'critical') {
        beginEmergencyCountdown('typed-message', textToSend.trim());
      }
      if (detection.level === 'confirm') {
        setPendingSafetyCheck(textToSend.trim());
        return;
      }
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setErrorMessage(null);

    // Build history for multi-turn context
    const history = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({
        role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
        parts: m.text,
      }));

    try {
      const res = await api.post<{ text: string }>('/api/gemini/chat', {
        message: textToSend.trim(),
        history,
      });

      if (res.success && res.data?.text) {
        const assistantMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: res.data.text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        setErrorMessage(res.error || 'Unable to receive response from Gemini AI.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'AI service communication interrupted. Please retry.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] max-w-4xl mx-auto space-y-4">
      {/* Top Header Card */}
      <div className="flex items-center justify-between pb-3 border-b border-border/80 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-brand flex items-center justify-center text-xl shadow-md shadow-primary/30">
            🤖
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <span>SafeSpace AI Companion</span>
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            </h1>
            <p className="text-[11px] text-text-muted">
              Confidential • Model: gemini-3.8-flash • No conversation training
            </p>
          </div>
        </div>
        <Badge variant="primary">Specialist Safety Agent</Badge>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-4 rounded-2xl bg-bg-surface/50 border border-border/60 p-4 sm:p-6 shadow-inner">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className="flex items-center gap-1.5 mb-1 text-[10px] text-text-muted px-1">
              <span>{msg.sender === 'user' ? 'You' : 'SafeSpace AI'}</span>
              <span>•</span>
              <span>{msg.timestamp}</span>
            </div>
            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                msg.sender === 'user'
                  ? 'bg-gradient-brand text-white shadow-md shadow-primary/20 rounded-tr-sm'
                  : 'bg-bg-card border border-border text-text-primary rounded-tl-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-start gap-2 pt-2">
            <div className="w-6 h-6 rounded-lg bg-primary/20 text-primary-light flex items-center justify-center text-xs">
              🤖
            </div>
            <div className="p-3 rounded-2xl bg-bg-card border border-border text-xs text-text-muted flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
              <span>Analyzing safety parameters & formulating guidance...</span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger flex items-start justify-between gap-3">
            <span>⚠️ {errorMessage}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const lastUserMsg = [...messages].reverse().find((m) => m.sender === 'user');
                if (lastUserMsg) sendMessage(lastUserMsg.text);
              }}
            >
              Retry
            </Button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Topics Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 shrink-0 scrollbar-none">
        <span className="text-[10px] text-text-muted uppercase tracking-wider shrink-0">Suggestions:</span>
        {DEFAULT_SUGGESTIONS.map((suggestion, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => sendMessage(suggestion)}
            className="text-[11px] whitespace-nowrap px-3 py-1 rounded-full bg-bg-card border border-border text-text-secondary hover:text-white hover:border-primary/50 transition-colors shrink-0"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {pendingSafetyCheck && (
        <div className="rounded-2xl border border-warning/40 bg-warning/10 p-4 text-xs text-text-secondary">
          <p className="font-semibold text-white">This may be a live safety concern. Do you need an emergency alert?</p>
          <p className="mt-1">Choosing “Yes” starts a five-second countdown. Choosing “Continue chat” sends your message to SafeSpace AI instead.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="danger" onClick={() => { beginEmergencyCountdown('typed-message', pendingSafetyCheck); setPendingSafetyCheck(null); }}>
              Yes, start countdown
            </Button>
            <Button size="sm" variant="outline" onClick={() => { const message = pendingSafetyCheck; setPendingSafetyCheck(null); void sendMessage(message, true); }}>
              Continue chat
            </Button>
          </div>
        </div>
      )}

      {/* Chat Input Bar */}
      <form onSubmit={handleFormSubmit} className="flex gap-2 shrink-0">
        <input
          type="text"
          placeholder="Describe your situation or ask a safety question..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          className="flex-1 bg-bg-surface border border-border rounded-2xl px-4 py-3 text-xs sm:text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50"
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={!input.trim() || isLoading}
          isLoading={isLoading}
          className="px-6 rounded-2xl shrink-0"
        >
          Send
        </Button>
      </form>
    </div>
  );
}
