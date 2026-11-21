'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

interface WebsiteSettingsData {
  id?: string;
  name: string;
  tagline: string;
  logoPath?: string | null;
  updatedAt?: string;
}

export default function WebsiteSettingsPage() {
  const [settings, setSettings] = useState<WebsiteSettingsData>({
    name: 'SafeSpace 2026',
    tagline: 'Your Safety. Your Privacy. Your Freedom.',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchSettings = async () => {
    setIsLoading(true);
    setError(null);

    const res = await api.get<{ settings: WebsiteSettingsData }>('/api/admin/settings');
    if (res.success && res.data?.settings) {
      setSettings(res.data.settings);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    const res = await api.put<{ settings: WebsiteSettingsData }>('/api/admin/settings', {
      name: settings.name,
      tagline: settings.tagline,
      logoPath: settings.logoPath,
    });

    if (res.success) {
      setSuccess('Website settings updated successfully.');
      setTimeout(() => setSuccess(null), 3000);
    } else {
      setError(res.error || 'Failed to save settings.');
    }
    setIsSaving(false);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="pb-2 border-b border-border/60">
        <h1 className="text-xl font-bold text-white tracking-tight">Website & Brand Settings</h1>
        <p className="text-xs text-text-muted mt-0.5">
          Basic brand identity and public metadata configuration
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-success/10 border border-success/30 text-xs text-success flex items-center gap-2">
          <span>✅</span>
          <span>{success}</span>
        </div>
      )}

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="md" label="Loading current settings..." />
        </div>
      ) : (
        <Card title="Brand Identity Details" subtitle="Displayed across public pages and notifications" headerBorder>
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Application Name"
              value={settings.name}
              onChange={(e) => setSettings({ ...settings, name: e.target.value })}
              placeholder="e.g. SafeSpace 2026"
              required
            />

            <Input
              label="Tagline / Motto"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              placeholder="e.g. Your Safety. Your Privacy. Your Freedom."
              required
            />

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Brand Logo Asset
              </label>
              <div className="flex items-center gap-4 p-4 rounded-xl bg-bg-surface border border-border">
                <div className="w-12 h-12 rounded-xl bg-gradient-brand flex items-center justify-center text-2xl shadow-md shadow-primary/30 shrink-0">
                  🛡️
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-text-primary">Default SafeSpace Shield</p>
                  <p className="text-[11px] text-text-muted">
                    Scalable vector icon with Mardi Gras purple & Blue-Magenta Violet gradients.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-end">
              <Button type="submit" variant="primary" size="md" isLoading={isSaving}>
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
