'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';

interface TrustedContact {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  telegramChatId: string | null;
  createdAt: string;
}

export default function TrustedContactsPage() {
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<TrustedContact | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');

  const fetchContacts = async () => {
    try {
      const res = await api.get<TrustedContact[]>('/api/users/trusted-contacts');
      if (res.success && Array.isArray(res.data)) {
        setContacts(res.data);
      }
    } catch (err) {
      console.error('Failed to load trusted contacts', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const openAddModal = () => {
    setSelectedContact(null);
    setName('');
    setEmail('');
    setPhone('');
    setTelegramChatId('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (c: TrustedContact) => {
    setSelectedContact(c);
    setName(c.name);
    setEmail(c.email || '');
    setPhone(c.phone || '');
    setTelegramChatId(c.telegramChatId || '');
    setFormError('');
    setModalOpen(true);
  };

  const openDeleteConfirm = (c: TrustedContact) => {
    setSelectedContact(c);
    setDeleteConfirmOpen(true);
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Contact name is required');
      return;
    }

    if (!email.trim() && !phone.trim() && !telegramChatId.trim()) {
      setFormError('At least one notification channel (Email, Phone, or Telegram) is required');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        telegramChatId: telegramChatId.trim() || undefined,
      };

      let res;
      if (selectedContact) {
        res = await api.put(`/api/users/trusted-contacts/${selectedContact.id}`, payload);
      } else {
        res = await api.post('/api/users/trusted-contacts', payload);
      }

      if (res.success) {
        setModalOpen(false);
        await fetchContacts();
      } else {
        setFormError(res.error || 'Failed to save contact');
      }
    } catch (err: any) {
      setFormError(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteContact = async () => {
    if (!selectedContact) return;
    setSubmitting(true);
    try {
      const res = await api.delete(`/api/users/trusted-contacts/${selectedContact.id}`);
      if (res.success) {
        setDeleteConfirmOpen(false);
        setSelectedContact(null);
        await fetchContacts();
      } else {
        alert(res.error || 'Failed to delete contact');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete contact');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Spinner size="lg" label="Loading trusted safety network..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Banner & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">👥</span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Trusted Contacts Network</h1>
            <Badge variant="outline">{contacts.length} / 10 Active</Badge>
          </div>
          <p className="text-sm text-text-secondary">
            These trusted individuals will receive instantaneous notifications with your GPS coordinates whenever you trigger an Emergency SOS.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={openAddModal}
          disabled={contacts.length >= 10}
          className="shrink-0"
        >
          ➕ Add Trusted Contact
        </Button>
      </div>

      {/* Info Notice */}
      <div className="p-4 rounded-xl bg-secondary/10 border border-secondary/20 flex items-start gap-3">
        <span className="text-xl">ℹ️</span>
        <div className="text-xs text-text-secondary leading-relaxed">
          <strong className="text-white">Multi-Channel Redundancy:</strong> We recommend adding both an Email address and Telegram Chat ID for your highest-priority emergency contacts so they receive alerts even if one communication channel experiences delays.
        </div>
      </div>

      {/* Contacts List Grid */}
      {contacts.length === 0 ? (
        <Card className="text-center py-12 border-dashed">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary-light flex items-center justify-center text-3xl mx-auto mb-4">
            👥
          </div>
          <h2 className="text-base font-bold text-white mb-1">No Trusted Contacts Added Yet</h2>
          <p className="text-xs text-text-secondary max-w-md mx-auto mb-6">
            In an emergency, SafeSpace notifies the contacts you list here. Add family members, friends, or trusted allies to activate your safety network.
          </p>
          <Button variant="primary" onClick={openAddModal}>
            Add First Contact Now
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contacts.map((contact) => (
            <Card key={contact.id} className="hover:border-primary/40 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-brand flex items-center justify-center text-white font-bold text-sm shadow-md">
                    {contact.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white leading-tight">{contact.name}</h2>
                    <span className="text-[10px] text-text-muted">
                      Added {new Date(contact.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(contact)}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-white hover:bg-bg-elevated transition-colors text-xs"
                    title="Edit Contact"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => openDeleteConfirm(contact)}
                    className="p-1.5 rounded-lg text-danger/80 hover:text-danger hover:bg-danger/10 transition-colors text-xs"
                    title="Delete Contact"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {/* Channels */}
              <div className="mt-4 pt-3 border-t border-border/60 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-muted flex items-center gap-1.5">
                    📧 Email
                  </span>
                  <span className="text-white font-mono truncate max-w-[200px]">
                    {contact.email || <span className="text-text-muted italic">Not configured</span>}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-muted flex items-center gap-1.5">
                    📱 Phone
                  </span>
                  <span className="text-white font-mono">
                    {contact.phone || <span className="text-text-muted italic">Not configured</span>}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-muted flex items-center gap-1.5">
                    ✈️ Telegram ID
                  </span>
                  <span className="text-white font-mono">
                    {contact.telegramChatId || <span className="text-text-muted italic">Not configured</span>}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={selectedContact ? 'Edit Trusted Contact' : 'Add New Trusted Contact'}
      >
        <form onSubmit={handleSaveContact} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-xs text-danger">
              {formError}
            </div>
          )}

          <Input
            label="Full Name *"
            placeholder="e.g. Alex Morgan"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Input
            label="Email Address (Emergency Dispatch)"
            type="email"
            placeholder="alex@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            helperText="Receives immediate GPS map link and SOS broadcast"
          />

          <Input
            label="Phone Number"
            type="tel"
            placeholder="+1 555-0199"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          <Input
            label="Telegram Chat ID"
            placeholder="e.g. 123456789"
            value={telegramChatId}
            onChange={(e) => setTelegramChatId(e.target.value)}
            helperText="Your contact can send /start to @SafeSpaceAlertBot to get their numeric ID"
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
            >
              {selectedContact ? 'Update Contact' : 'Save Contact'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* DELETE CONFIRM MODAL */}
      <Modal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Remove Trusted Contact"
      >
        <div className="space-y-4">
          <p className="text-xs text-text-secondary leading-relaxed">
            Are you sure you want to remove <strong className="text-white">{selectedContact?.name}</strong> from your trusted network? They will no longer receive emergency alerts if you trigger an SOS.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Keep Contact
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleDeleteContact}
              isLoading={submitting}
            >
              Yes, Remove
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
