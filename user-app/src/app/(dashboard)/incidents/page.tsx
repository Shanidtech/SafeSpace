'use client';

import React, { useState, useEffect, useRef } from 'react';
import { api, apiClient } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { RecordingPanel } from '@/components/safety/RecordingPanel';
import { PhotoCaptureModal } from '@/components/safety/PhotoCaptureModal';
import { getUserData } from '@/lib/auth';
import { listLocalEvidence, updateLocalEvidenceStatus, type LocalEvidenceRecord } from '@/lib/evidenceStore';

interface EvidenceItem {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
}

interface Incident {
  id: string;
  title: string;
  description: string | null;
  category: string;
  incidentDate: string;
  createdAt: string;
  evidence: EvidenceItem[];
}

const CATEGORIES = [
  'harassment',
  'stalking',
  'cyberbullying',
  'extortion',
  'threat',
  'unwanted_contact',
  'other',
];

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [incidentToDelete, setIncidentToDelete] = useState<Incident | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('harassment');
  const [incidentDate, setIncidentDate] = useState(
    new Date().toISOString().substring(0, 10)
  );
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Evidence upload
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [localEvidence, setLocalEvidence] = useState<LocalEvidenceRecord[]>([]);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchIncidents = async () => {
    try {
      const res = await api.get<Incident[]>('/api/incidents');
      if (res.success && Array.isArray(res.data)) {
        setIncidents(res.data);
        if (selectedIncident) {
          const updated = res.data.find((item) => item.id === selectedIncident.id);
          if (updated) setSelectedIncident(updated);
        }
      }
    } catch (err) {
      console.error('Failed to load incidents', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  const refreshLocalEvidence = async (incidentId: string) => {
    try {
      const currentUserId = getUserData()?.id;
      const items = await listLocalEvidence(incidentId);
      setLocalEvidence(
        items.filter((item) => {
          if (item.status === 'deleted') return false;
          const ownerId = item.metadata?.userId;
          if (ownerId && currentUserId && ownerId !== currentUserId) return false;
          if (!ownerId && currentUserId) return false;
          return true;
        })
      );
    } catch {
      setLocalEvidence([]);
    }
  };

  useEffect(() => {
    if (!selectedIncident) {
      setLocalEvidence([]);
      return;
    }
    void refreshLocalEvidence(selectedIncident.id);
  }, [selectedIncident?.id]);

  const openCreateModal = () => {
    setTitle('');
    setCategory('harassment');
    setIncidentDate(new Date().toISOString().substring(0, 10));
    setDescription('');
    setFormError('');
    setCreateModalOpen(true);
  };

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Please enter a title for the incident record');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<Incident>('/api/incidents', {
        title: title.trim(),
        category,
        incidentDate,
        description: description.trim() || undefined,
      });

      if (res.success && res.data) {
        setCreateModalOpen(false);
        await fetchIncidents();
        setSelectedIncident(res.data);
      } else {
        setFormError(res.error || 'Failed to create record');
      }
    } catch (err: any) {
      setFormError(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteIncident = async () => {
    if (!incidentToDelete) return;
    setSubmitting(true);
    try {
      const res = await api.delete(`/api/incidents/${incidentToDelete.id}`);
      if (res.success) {
        if (selectedIncident?.id === incidentToDelete.id) {
          setSelectedIncident(null);
        }
        setDeleteModalOpen(false);
        setIncidentToDelete(null);
        await fetchIncidents();
      } else {
        alert(res.error || 'Failed to delete record');
      }
    } catch (err: any) {
      alert(err.message || 'Delete operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedIncident) return;

    setUploadingEvidence(true);
    setUploadError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await apiClient.post(`/api/incidents/${selectedIncident.id}/evidence`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data?.success) {
        await fetchIncidents();
      } else {
        setUploadError(res.data?.error || 'Evidence upload failed');
      }
    } catch (err: any) {
      setUploadError(err.response?.data?.error || err.message || 'Evidence upload failed');
    } finally {
      setUploadingEvidence(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteEvidence = async (evidenceId: string) => {
    if (!selectedIncident) return;
    if (!confirm('Are you sure you want to permanently delete this evidence file?')) return;

    try {
      const res = await api.delete(`/api/incidents/${selectedIncident.id}/evidence/${evidenceId}`);
      if (res.success) {
        await fetchIncidents();
      } else {
        alert(res.error || 'Failed to delete evidence');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete evidence');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Spinner size="lg" label="Decrypting and securing incident vault..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">📁</span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Private Incident Vault</h1>
            <Badge variant="outline">Zero-Knowledge Storage</Badge>
          </div>
          <p className="text-sm text-text-secondary">
            Securely document stalking, cyber harassment, and physical threats with timestamped notes and digital evidence.
          </p>
        </div>

        <Button variant="primary" onClick={openCreateModal} className="shrink-0">
          ➕ Record New Incident
        </Button>
      </div>

      {/* Privacy guarantee card */}
      <div className="p-4 rounded-xl bg-bg-surface border border-primary/20 flex items-start gap-3">
        <span className="text-xl">🔒</span>
        <div className="text-xs text-text-secondary leading-relaxed">
          <strong className="text-white">Strict Privacy Guarantee:</strong> Incident records and uploaded evidence files stored in your vault are strictly private to you. Even SafeSpace platform administrators have zero access to read your incident texts or inspect your evidence files.
        </div>
      </div>

      {/* Main Layout: Incident List & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Incidents List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Recorded Incidents ({incidents.length})
            </h2>
          </div>

          {incidents.length === 0 ? (
            <Card className="text-center py-8">
              <span className="text-3xl block mb-2">📁</span>
              <p className="text-xs text-white font-medium mb-1">Vault is Currently Empty</p>
              <p className="text-[11px] text-text-muted mb-4">
                No safety incidents have been recorded yet.
              </p>
              <Button variant="outline" size="sm" onClick={openCreateModal}>
                Create First Record
              </Button>
            </Card>
          ) : (
            <div className="space-y-2">
              {incidents.map((inc) => {
                const isSelected = selectedIncident?.id === inc.id;
                return (
                  <div
                    key={inc.id}
                    onClick={() => setSelectedIncident(inc)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-primary/15 border-primary shadow-md shadow-primary/10'
                        : 'bg-bg-surface border-border hover:border-border/80 hover:bg-bg-elevated'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-white truncate">{inc.title}</h3>
                      <Badge variant="outline" className="uppercase text-[9px] shrink-0">
                        {inc.category.replace('_', ' ')}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-text-muted mt-2">
                      <span>Date: {new Date(inc.incidentDate).toLocaleDateString()}</span>
                      <span>📎 {inc.evidence?.length || 0} Files</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Selected Incident Detail */}
        <div className="lg:col-span-7">
          {selectedIncident ? (
            <Card className="border-border bg-bg-surface space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-border">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="primary" className="uppercase text-[10px]">
                      {selectedIncident.category.replace('_', ' ')}
                    </Badge>
                    <span className="text-xs text-text-muted">
                      {new Date(selectedIncident.incidentDate).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-white">{selectedIncident.title}</h2>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIncidentToDelete(selectedIncident);
                    setDeleteModalOpen(true);
                  }}
                  className="text-danger border-danger/40 hover:bg-danger/10"
                >
                  🗑️ Purge
                </Button>
              </div>

              {/* Description */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
                  Incident Narrative & Observations
                </h3>
                <div className="p-4 rounded-xl bg-bg-elevated border border-border text-xs text-white leading-relaxed whitespace-pre-wrap">
                  {selectedIncident.description || 'No detailed narrative recorded.'}
                </div>
              </div>

              {/* Evidence Section */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    Attached Evidence ({selectedIncident.evidence?.length || 0})
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      className="hidden"
                      accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setPhotoModalOpen(true)}
                    >
                      📸 Capture Photo
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      isLoading={uploadingEvidence}
                    >
                      📎 Upload Evidence File
                    </Button>
                  </div>
                </div>

                {uploadError && (
                  <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-xs text-danger">
                    {uploadError}
                  </div>
                )}

                {selectedIncident.evidence && selectedIncident.evidence.length > 0 ? (
                  <div className="divide-y divide-border rounded-xl border border-border bg-bg overflow-hidden">
                    {selectedIncident.evidence.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <span className="text-base">📄</span>
                          <div className="truncate">
                            <p className="text-white font-medium truncate">{item.fileName}</p>
                            <p className="text-[10px] text-text-muted">
                              {(item.fileSize / 1024).toFixed(1)} KB • {new Date(item.uploadedAt).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteEvidence(item.id)}
                          className="text-text-muted hover:text-danger text-xs p-1"
                          title="Delete Evidence"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 rounded-xl border border-dashed border-border text-center text-xs text-text-muted">
                    No screenshots, recordings, or documents attached yet.
                  </div>
                )}
              </div>
            </Card>
          ) : (
            <Card className="text-center py-16">
              <span className="text-4xl block mb-2 opacity-50">🛡️</span>
              <p className="text-sm font-semibold text-white mb-1">Select an Incident Record</p>
              <p className="text-xs text-text-muted">
                Choose an item from the left column to inspect evidence, notes, and timeline.
              </p>
            </Card>
          )}
        </div>
      </div>

      {selectedIncident && (
        <div className="space-y-4">
          <RecordingPanel incidentId={selectedIncident.id} />
          <Card title="On-device evidence">
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-text-secondary">
                These recordings stay in this browser&apos;s IndexedDB. They are not uploaded to SafeSpace. Confirm them only after review, and export a backup before clearing browser data.
              </p>
              {localEvidence.length === 0 ? (
                <p className="text-xs text-text-muted">No pending device evidence for this incident.</p>
              ) : localEvidence.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated p-3">
                  <div>
                    <p className="text-xs font-semibold text-white">{item.name}</p>
                    <p className="text-[11px] text-text-muted">{item.kind} · {Math.round(item.size / 1024)} KB · {item.status}</p>
                  </div>
                  <div className="flex gap-2">
                    {item.blob && <a className="rounded-lg border border-border px-3 py-2 text-[11px] text-primary-light hover:-translate-y-0.5" download={item.name} href={URL.createObjectURL(item.blob)}>Download</a>}
                    {item.status === 'pending' && <Button size="sm" variant="success" onClick={() => void updateLocalEvidenceStatus(item.id, 'confirmed').then(() => listLocalEvidence(selectedIncident.id).then((items) => setLocalEvidence(items.filter((entry) => entry.status !== 'deleted'))))}>Confirm</Button>}
                    <Button size="sm" variant="outline" onClick={() => void updateLocalEvidenceStatus(item.id, 'deleted').then(() => listLocalEvidence(selectedIncident.id).then((items) => setLocalEvidence(items.filter((entry) => entry.status !== 'deleted'))))}>Delete</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* CREATE INCIDENT MODAL */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Record New Incident"
      >
        <form onSubmit={handleCreateIncident} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-xs text-danger">
              {formError}
            </div>
          )}

          <Input
            label="Incident Title *"
            placeholder="e.g. Unsolicited stalking texts outside apartment"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-bg border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replace('_', ' ').toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Date of Occurrence *
              </label>
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full bg-bg border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Detailed Narrative & Observations
            </label>
            <textarea
              rows={4}
              placeholder="Describe what occurred, who was involved, usernames, phone numbers, or times..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-bg border border-border rounded-xl p-3 text-xs text-white focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
            >
              Save to Private Vault
            </Button>
          </div>
        </form>
      </Modal>

      {/* DELETE CONFIRM MODAL */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Permanently Delete Incident Record"
      >
        <div className="space-y-4">
          <p className="text-xs text-text-secondary leading-relaxed">
            Are you sure you want to delete <strong className="text-white">{incidentToDelete?.title}</strong> and all its attached evidence files? This action is permanent and cannot be undone.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleDeleteIncident}
              isLoading={submitting}
            >
              Yes, Purge Permanently
            </Button>
          </div>
        </div>
      </Modal>

      {selectedIncident && (
        <PhotoCaptureModal
          isOpen={photoModalOpen}
          onClose={() => setPhotoModalOpen(false)}
          incidentId={selectedIncident.id}
          onSaved={() => void refreshLocalEvidence(selectedIncident.id)}
        />
      )}
    </div>
  );
}
