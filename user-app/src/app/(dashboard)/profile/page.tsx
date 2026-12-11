'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { setUserData, clearUserSession } from '@/lib/auth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  updatedAt: string;
}

type EvidencePreferences = {
  emergencyRecording: boolean;
  manualRecording: boolean;
  emergencyPhotos: boolean;
  gpsHistory: boolean;
  emergencyTranscript: boolean;
  incidentSummary: boolean;
  confirmBeforeWallet: boolean;
};

const DEFAULT_EVIDENCE_PREFERENCES: EvidencePreferences = {
  emergencyRecording: true,
  manualRecording: true,
  emergencyPhotos: false,
  gpsHistory: true,
  emergencyTranscript: false,
  incidentSummary: false,
  confirmBeforeWallet: true,
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Profile Edit State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [evidencePreferences, setEvidencePreferences] = useState<EvidencePreferences>(DEFAULT_EVIDENCE_PREFERENCES);
  const [preferencesMessage, setPreferencesMessage] = useState('');

  const fetchProfile = async () => {
    try {
      const res = await api.get<UserProfile>('/api/users/me');
      if (res.success && res.data) {
        setProfile(res.data);
        setName(res.data.name);
        setPhone(res.data.phone || '');
        setUserData({
          id: res.data.id,
          email: res.data.email,
          name: res.data.name,
          role: 'USER',
        });
      }
    } catch (err) {
      console.error('Failed to load user profile', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    try {
      const stored = window.localStorage.getItem('safespace-evidence-preferences');
      if (stored) setEvidencePreferences({ ...DEFAULT_EVIDENCE_PREFERENCES, ...JSON.parse(stored) });
    } catch {
      setEvidencePreferences(DEFAULT_EVIDENCE_PREFERENCES);
    }
  }, []);

  const saveEvidencePreferences = (next: EvidencePreferences) => {
    setEvidencePreferences(next);
    window.localStorage.setItem('safespace-evidence-preferences', JSON.stringify(next));
    setPreferencesMessage('Evidence and recording preferences saved on this device.');
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMessage(null);

    try {
      const res = await api.put<UserProfile>('/api/users/me', {
        name: name.trim(),
        phone: phone.trim() || null,
      });

      if (res.success && res.data) {
        setProfile(res.data);
        setProfileMessage({ type: 'success', text: 'Profile details saved successfully.' });
      } else {
        setProfileMessage({ type: 'error', text: res.error || 'Failed to update profile.' });
      }
    } catch (err: any) {
      setProfileMessage({ type: 'error', text: err.message || 'Network request failed.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSaving(true);
    setPasswordMessage(null);

    if (newPassword.length < 8) {
      setPasswordMessage({ type: 'error', text: 'New password must be at least 8 characters long.' });
      setPasswordSaving(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'New passwords do not match.' });
      setPasswordSaving(false);
      return;
    }

    try {
      const res = await api.post('/api/users/change-password', {
        currentPassword,
        newPassword,
      });

      if (res.success) {
        setPasswordMessage({ type: 'success', text: 'Password changed successfully.' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordMessage({ type: 'error', text: res.error || 'Failed to change password.' });
      }
    } catch (err: any) {
      setPasswordMessage({ type: 'error', text: err.message || 'Operation failed.' });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleLogout = () => {
    clearUserSession();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Spinner size="lg" label="Loading account settings..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">👤</span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Account & Privacy Settings</h1>
            <Badge variant="success">Active Protection</Badge>
          </div>
          <p className="text-sm text-text-secondary">
            Manage your personal profile, credentials, and data privacy options.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleLogout} className="text-danger border-danger/40 hover:bg-danger/10">
          🚪 Sign Out
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Card */}
        <Card title="Personal Information">
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            {profileMessage && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  profileMessage.type === 'success'
                    ? 'bg-success/10 border-success/20 text-success'
                    : 'bg-danger/10 border-danger/20 text-danger'
                }`}
              >
                {profileMessage.text}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Email Address (Permanent ID)
              </label>
              <input
                type="email"
                disabled
                value={profile?.email || ''}
                className="w-full bg-bg border border-border/60 rounded-xl px-3 py-2 text-xs text-text-muted cursor-not-allowed font-mono"
              />
              <span className="text-[10px] text-text-muted mt-1 block">
                Email cannot be modified as it is tied to cryptographic session keys.
              </span>
            </div>

            <Input
              label="Full Name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Input
              label="Phone Number"
              type="tel"
              placeholder="+1 555-0100"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              helperText="Used for SMS emergency dispatch if enabled"
            />

            <div className="pt-2">
              <Button type="submit" variant="primary" size="sm" isLoading={profileSaving}>
                Save Profile Changes
              </Button>
            </div>
          </form>
        </Card>

        {/* Password Security Card */}
        <Card title="Security & Password">
          <form onSubmit={handleChangePassword} className="space-y-4">
            {passwordMessage && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  passwordMessage.type === 'success'
                    ? 'bg-success/10 border-success/20 text-success'
                    : 'bg-danger/10 border-danger/20 text-danger'
                }`}
              >
                {passwordMessage.text}
              </div>
            )}

            <Input
              label="Current Password"
              type="password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />

            <Input
              label="New Password"
              type="password"
              placeholder="Min. 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />

            <Input
              label="Confirm New Password"
              type="password"
              placeholder="Repeat new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <div className="pt-2">
              <Button type="submit" variant="secondary" size="sm" isLoading={passwordSaving}>
                Update Password
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <Card title="Evidence & Recording Preferences">
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-text-secondary">These controls govern the browser-local evidence workflow. Private recordings and pending evidence stay on this device; clearing browser data can remove them.</p>
          <div className="grid gap-2 md:grid-cols-2">
            {([
              ['emergencyRecording', 'Automatic emergency recording'],
              ['manualRecording', 'Manual recording'],
              ['emergencyPhotos', 'Emergency photographs'],
              ['gpsHistory', 'GPS history collection'],
              ['emergencyTranscript', 'Emergency transcript storage'],
              ['incidentSummary', 'AI incident summary storage'],
              ['confirmBeforeWallet', 'Ask before confirming evidence'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated px-3 text-xs text-text-secondary">
                <span>{label}</span>
                <input type="checkbox" checked={evidencePreferences[key]} onChange={(event) => saveEvidencePreferences({ ...evidencePreferences, [key]: event.target.checked })} />
              </label>
            ))}
          </div>
          {preferencesMessage && <p className="text-xs text-success">{preferencesMessage}</p>}
          <p className="text-[11px] leading-relaxed text-text-muted">Camera permission, browser indicators, and device storage limits always override these preferences. SafeSpace cannot guarantee recording after a browser or device is terminated.</p>
        </div>
      </Card>

      {/* Privacy Vault Guarantee */}
      <Card title="Privacy & Cryptographic Vault Security">
        <div className="space-y-3 text-xs text-text-secondary leading-relaxed">
          <p>
            SafeSpace 2026 operates on a <strong className="text-white">Zero-Knowledge Administrative Model</strong>. Platform super-administrators can view aggregated cluster densities and system health, but have zero access to your private incident files, voice interaction recordings, or confidential evidence.
          </p>
          <div className="p-3 rounded-xl bg-bg border border-border flex items-center justify-between text-xs">
            <span className="text-text-muted">Active Session Status:</span>
            <span className="text-success font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-success" /> Encrypted & Active
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
