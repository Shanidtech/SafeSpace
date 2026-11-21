'use client';

import React, { useState } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';

interface MessageAnalysisResult {
  threatScore: number;
  threatLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  flaggedPatterns: string[];
  recommendations: string[];
  analysisSummary: string;
}

interface LinkAnalysisResult {
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  isSuspicious: boolean;
  riskFactors: string[];
  safetyRecommendations: string[];
  analysisSummary: string;
}

export default function SafetyToolsPage() {
  const [activeTab, setActiveTab] = useState<'message' | 'link'>('message');

  // Message Analyzer state
  const [messageText, setMessageText] = useState('');
  const [platform, setPlatform] = useState('Instagram');
  const [senderContext, setSenderContext] = useState('Unknown Stranger');
  const [analyzingMessage, setAnalyzingMessage] = useState(false);
  const [messageResult, setMessageResult] = useState<MessageAnalysisResult | null>(null);
  const [messageError, setMessageError] = useState('');

  // Link Analyzer state
  const [urlInput, setUrlInput] = useState('');
  const [analyzingLink, setAnalyzingLink] = useState(false);
  const [linkResult, setLinkResult] = useState<LinkAnalysisResult | null>(null);
  const [linkError, setLinkError] = useState('');

  const handleAnalyzeMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    setAnalyzingMessage(true);
    setMessageError('');
    setMessageResult(null);

    try {
      const res = await api.post<MessageAnalysisResult>('/api/gemini/analyze/message', {
        messageText: messageText.trim(),
        platform,
        senderContext,
      });

      if (res.success && res.data) {
        setMessageResult(res.data);
      } else {
        setMessageError(res.error || 'Failed to analyze message');
      }
    } catch (err: any) {
      setMessageError(err.message || 'Analysis failed');
    } finally {
      setAnalyzingMessage(false);
    }
  };

  const handleAnalyzeLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    setAnalyzingLink(true);
    setLinkError('');
    setLinkResult(null);

    try {
      const res = await api.post<LinkAnalysisResult>('/api/gemini/analyze/link', {
        url: urlInput.trim(),
      });

      if (res.success && res.data) {
        setLinkResult(res.data);
      } else {
        setLinkError(res.error || 'Failed to inspect link');
      }
    } catch (err: any) {
      setLinkError(err.message || 'Inspection failed');
    } finally {
      setAnalyzingLink(false);
    }
  };

  const getThreatBadgeVariant = (level: string) => {
    switch (level) {
      case 'CRITICAL':
      case 'HIGH':
        return 'danger';
      case 'MEDIUM':
        return 'warning';
      default:
        return 'success';
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="pb-4 border-b border-border">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-2xl">🛡️</span>
          <h1 className="text-2xl font-bold text-white tracking-tight">Digital Threat & Safety Tools</h1>
          <Badge variant="outline">Gemini 3.8 Intelligence</Badge>
        </div>
        <p className="text-sm text-text-secondary">
          Evaluate suspicious messages, extortion attempts, stalker behavior, and untrusted URLs with privacy-first AI analysis.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border gap-2">
        <button
          onClick={() => setActiveTab('message')}
          className={`pb-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'message'
              ? 'border-primary text-white'
              : 'border-transparent text-text-muted hover:text-white'
          }`}
        >
          <span>💬</span>
          <span>Suspicious Message & Harassment Analyzer</span>
        </button>

        <button
          onClick={() => setActiveTab('link')}
          className={`pb-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'link'
              ? 'border-primary text-white'
              : 'border-transparent text-text-muted hover:text-white'
          }`}
        >
          <span>🔗</span>
          <span>Suspicious URL & Phishing Inspector</span>
        </button>
      </div>

      {/* TAB 1: MESSAGE ANALYZER */}
      {activeTab === 'message' && (
        <div className="space-y-6">
          <Card title="Analyze Suspicious Communication">
            <form onSubmit={handleAnalyzeMessage} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Origin Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full bg-bg border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                  >
                    <option value="Instagram">Instagram Direct</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="SMS">SMS / Text Message</option>
                    <option value="Telegram">Telegram</option>
                    <option value="Dating App">Tinder / Bumble / Hinge</option>
                    <option value="Email">Email</option>
                    <option value="Discord">Discord</option>
                    <option value="Other">Other / Unknown</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Sender Relationship
                  </label>
                  <select
                    value={senderContext}
                    onChange={(e) => setSenderContext(e.target.value)}
                    className="w-full bg-bg border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                  >
                    <option value="Unknown Stranger">Unknown Stranger</option>
                    <option value="Anonymous Account">Anonymous / Faux Profile</option>
                    <option value="Ex-Partner">Ex-Partner / Former Associate</option>
                    <option value="Acquaintance">Acquaintance / Colleague</option>
                    <option value="Repeated Contact">Persistent Unwanted Contact</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Message Content to Analyze *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Paste the received message, threat, or extortion text here..."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="w-full bg-bg border border-border rounded-xl p-3 text-xs text-white focus:outline-none focus:border-primary"
                />
              </div>

              {messageError && (
                <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-xs text-danger">
                  {messageError}
                </div>
              )}

              <div className="flex justify-between items-center pt-2">
                <span className="text-[11px] text-text-muted">
                  🔒 Zero-log analysis. Submissions are processed privately and not shared.
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={analyzingMessage}
                >
                  🔍 Analyze Threat Level
                </Button>
              </div>
            </form>
          </Card>

          {/* MESSAGE RESULT */}
          {messageResult && (
            <Card className="border-primary/40 bg-bg-surface space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
                <div>
                  <h3 className="text-base font-bold text-white">Threat Assessment Report</h3>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Analyzed by Gemini Safety Engine
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-text-muted">Threat Score</p>
                    <p className="text-xl font-black text-white">{messageResult.threatScore} / 100</p>
                  </div>
                  <Badge variant={getThreatBadgeVariant(messageResult.threatLevel)} className="text-sm px-3 py-1">
                    {messageResult.threatLevel} RISK
                  </Badge>
                </div>
              </div>

              {/* Summary */}
              <div>
                <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Executive Assessment
                </h4>
                <p className="text-xs text-white leading-relaxed p-3 rounded-xl bg-bg-elevated border border-border">
                  {messageResult.analysisSummary}
                </p>
              </div>

              {/* Flagged Patterns */}
              {messageResult.flaggedPatterns && messageResult.flaggedPatterns.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                    Identified Warning Flags
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {messageResult.flaggedPatterns.map((pattern, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-danger/15 text-danger border border-danger/30 text-xs font-medium"
                      >
                        ⚠️ {pattern}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {messageResult.recommendations && messageResult.recommendations.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                    Actionable Safety Steps
                  </h4>
                  <ul className="space-y-2">
                    {messageResult.recommendations.map((rec, idx) => (
                      <li
                        key={idx}
                        className="p-3 rounded-xl bg-bg border border-border text-xs text-text-secondary flex items-start gap-2.5"
                      >
                        <span className="text-primary-light font-bold">✓</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: LINK ANALYZER */}
      {activeTab === 'link' && (
        <div className="space-y-6">
          <Card title="Inspect Suspicious or Unfamiliar Link">
            <form onSubmit={handleAnalyzeLink} className="space-y-4">
              <Input
                label="URL / Web Link *"
                type="text"
                placeholder="https://example-secure-login.xyz/verify?token=..."
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                required
                helperText="SafeSpace evaluates domain structures, deceptive homographs, and phishing patterns without visiting the URL directly."
              />

              {linkError && (
                <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-xs text-danger">
                  {linkError}
                </div>
              )}

              <div className="flex justify-between items-center pt-2">
                <span className="text-[11px] text-text-muted">
                  🛡️ Safe sandbox inspection — Link is never loaded or executed.
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={analyzingLink}
                >
                  🔎 Check Link Safety
                </Button>
              </div>
            </form>
          </Card>

          {/* LINK RESULT */}
          {linkResult && (
            <Card className="border-primary/40 bg-bg-surface space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
                <div>
                  <h3 className="text-base font-bold text-white">URL Security Evaluation</h3>
                  <p className="text-xs text-text-secondary mt-0.5 truncate max-w-sm">
                    {urlInput}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-text-muted">Risk Score</p>
                    <p className="text-xl font-black text-white">{linkResult.riskScore} / 100</p>
                  </div>
                  <Badge variant={getThreatBadgeVariant(linkResult.riskLevel)} className="text-sm px-3 py-1">
                    {linkResult.riskLevel} RISK
                  </Badge>
                </div>
              </div>

              {/* Assessment */}
              <div>
                <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Structural Findings
                </h4>
                <p className="text-xs text-white leading-relaxed p-3 rounded-xl bg-bg-elevated border border-border">
                  {linkResult.analysisSummary}
                </p>
              </div>

              {/* Risk Factors */}
              {linkResult.riskFactors && linkResult.riskFactors.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                    Identified Vulnerability Indicators
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {linkResult.riskFactors.map((factor, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-danger/15 text-danger border border-danger/30 text-xs font-medium"
                      >
                        ⚠️ {factor}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Advice */}
              {linkResult.safetyRecommendations && linkResult.safetyRecommendations.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                    Recommended Protection
                  </h4>
                  <ul className="space-y-2">
                    {linkResult.safetyRecommendations.map((rec, idx) => (
                      <li
                        key={idx}
                        className="p-3 rounded-xl bg-bg border border-border text-xs text-text-secondary flex items-start gap-2.5"
                      >
                        <span className="text-primary-light font-bold">✓</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
