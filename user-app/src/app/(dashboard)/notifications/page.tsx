'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await api.get<NotificationItem[]>('/api/notifications');
      if (res.success && Array.isArray(res.data)) {
        setNotifications(res.data);
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      const res = await api.patch(`/api/notifications/${id}/read`);
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, read: true } : n))
        );
      }
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    setActionLoading(true);
    try {
      const res = await api.post('/api/notifications/read-all');
      if (res.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      }
    } catch (err) {
      console.error('Failed to mark all read', err);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'emergency':
        return '🚨';
      case 'hotspot':
      case 'cluster':
        return '📍';
      case 'security':
        return '🛡️';
      case 'system':
        return '⚙️';
      default:
        return '📢';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Spinner size="lg" label="Retrieving security notifications..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">🔔</span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Security Notifications</h1>
            {unreadCount > 0 && (
              <Badge variant="primary">{unreadCount} Unread</Badge>
            )}
          </div>
          <p className="text-sm text-text-secondary">
            System notices, emergency broadcasts, and community threat alerts for your account.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllAsRead}
            isLoading={actionLoading}
            className="shrink-0"
          >
            ✓ Mark All as Read
          </Button>
        )}
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
            filter === 'all'
              ? 'bg-primary text-white'
              : 'bg-bg-elevated text-text-muted hover:text-white'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          onClick={() => setFilter('unread')}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
            filter === 'unread'
              ? 'bg-primary text-white'
              : 'bg-bg-elevated text-text-muted hover:text-white'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notification List */}
      {filteredNotifications.length === 0 ? (
        <Card className="text-center py-12">
          <span className="text-3xl block mb-2 opacity-50">🔔</span>
          <p className="text-sm font-semibold text-white mb-1">
            {filter === 'unread' ? 'No Unread Notifications' : 'No Notifications'}
          </p>
          <p className="text-xs text-text-muted">
            {filter === 'unread'
              ? 'You have caught up with all safety advisories.'
              : 'You do not have any notices at this time.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notif) => (
            <div
              key={notif.id}
              className={`p-4 rounded-xl border transition-all ${
                notif.read
                  ? 'bg-bg-surface border-border opacity-80'
                  : 'bg-bg-elevated border-primary/40 shadow-sm shadow-primary/10'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-bg border border-border flex items-center justify-center text-base shrink-0">
                    {getTypeIcon(notif.type)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xs font-bold text-white leading-tight">{notif.title}</h2>
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                      {notif.message}
                    </p>
                    <p className="text-[10px] text-text-muted mt-2">
                      {new Date(notif.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {!notif.read && (
                  <button
                    onClick={() => handleMarkAsRead(notif.id)}
                    className="text-xs text-primary-light hover:underline shrink-0 p-1 font-medium"
                    title="Mark as read"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
