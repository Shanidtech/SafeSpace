'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Table, Column } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  createdAt: string;
  lastActiveAt: string | null;
  _count: {
    emergencyAlerts: number;
    incidentRecords: number;
    trustedContacts: number;
    geminiUsage: number;
  };
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Detail & Status Action Modals
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [statusModalUser, setStatusModalUser] = useState<UserRecord | null>(null);
  const [targetStatus, setTargetStatus] = useState<'ACTIVE' | 'INACTIVE' | 'SUSPENDED'>('ACTIVE');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const query = new URLSearchParams({
      page: page.toString(),
      limit: '10',
      ...(search ? { search } : {}),
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    });

    const res = await api.get<{ users: UserRecord[]; total: number; totalPages: number }>(
      `/api/admin/users?${query.toString()}`
    );

    if (res.success && res.data) {
      setUsers(res.data.users);
      setTotalPages(res.data.totalPages || 1);
      setTotalCount(res.data.total || 0);
    } else {
      setError(res.error || 'Failed to fetch users');
    }
    setIsLoading(false);
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleStatusChange = async () => {
    if (!statusModalUser) return;
    setIsUpdatingStatus(true);

    const res = await api.patch<{ user: UserRecord }>(
      `/api/admin/users/${statusModalUser.id}/status`,
      { status: targetStatus }
    );

    if (res.success) {
      setStatusModalUser(null);
      fetchUsers();
    } else {
      alert(res.error || 'Failed to update user status');
    }
    setIsUpdatingStatus(false);
  };

  const columns: Column<UserRecord>[] = [
    {
      header: 'User / Identity',
      cell: (user) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 text-primary-light font-bold flex items-center justify-center text-xs">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-text-primary text-xs">{user.name}</p>
            <p className="text-[11px] text-text-muted">{user.email}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (user) => (
        <Badge
          variant={
            user.status === 'ACTIVE'
              ? 'success'
              : user.status === 'SUSPENDED'
              ? 'danger'
              : 'default'
          }
        >
          {user.status}
        </Badge>
      ),
    },
    {
      header: 'Contacts',
      cell: (user) => (
        <span className="text-xs text-text-secondary">{user._count.trustedContacts}</span>
      ),
    },
    {
      header: 'SOS Triggers',
      cell: (user) => (
        <span className="text-xs text-text-secondary">{user._count.emergencyAlerts}</span>
      ),
    },
    {
      header: 'AI Inquiries',
      cell: (user) => (
        <span className="text-xs text-text-secondary">{user._count.geminiUsage}</span>
      ),
    },
    {
      header: 'Joined Date',
      cell: (user) => (
        <span className="text-xs text-text-muted">
          {new Date(user.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Actions',
      cell: (user) => (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedUser(user);
            }}
          >
            Inspect
          </Button>

          {user.status === 'SUSPENDED' ? (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setStatusModalUser(user);
                setTargetStatus('ACTIVE');
              }}
            >
              Restore
            </Button>
          ) : (
            <Button
              variant="danger"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setStatusModalUser(user);
                setTargetStatus('SUSPENDED');
              }}
            >
              Suspend
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">User Directory & Governance</h1>
          <p className="text-xs text-text-muted mt-0.5">
            Total {totalCount} accounts registered across SafeSpace platform
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchUsers} leftIcon={<span>🔄</span>}>
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
          {error}
        </div>
      )}

      {/* Filter and Search Bar */}
      <Card className="p-4 bg-bg-surface">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="flex-1 w-full">
            <Input
              placeholder="Search by user name or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={<span>🔍</span>}
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label className="text-xs text-text-muted whitespace-nowrap">Filter Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="bg-bg-card border border-border text-text-primary text-xs rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Users Table */}
      <Table columns={columns} data={users} isLoading={isLoading} emptyMessage="No users match the search criteria" />

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-text-muted">
            Showing Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* User Inspect Modal (Privacy Enforced) */}
      <Modal
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name || 'User Profile'}
        description="Public account details and feature utilization metrics"
        size="md"
        footer={
          <Button variant="outline" size="sm" onClick={() => setSelectedUser(null)}>
            Close
          </Button>
        }
      >
        {selectedUser && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-bg-card border border-border space-y-2">
              <div className="flex justify-between">
                <span className="text-text-muted">Account ID:</span>
                <span className="font-mono text-text-primary">{selectedUser.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Email:</span>
                <span className="text-text-primary font-medium">{selectedUser.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Phone:</span>
                <span className="text-text-primary">{selectedUser.phone || 'Not provided'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Status:</span>
                <Badge
                  variant={
                    selectedUser.status === 'ACTIVE'
                      ? 'success'
                      : selectedUser.status === 'SUSPENDED'
                      ? 'danger'
                      : 'default'
                  }
                >
                  {selectedUser.status}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Registered On:</span>
                <span className="text-text-primary">
                  {new Date(selectedUser.createdAt).toLocaleString()}
                </span>
              </div>
            </div>

            <h4 className="font-semibold text-text-primary mt-4">Feature Activity Summary</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-bg-card border border-border text-center">
                <p className="text-text-muted text-[11px]">Emergency SOS Triggered</p>
                <p className="text-lg font-bold text-danger mt-1">
                  {selectedUser._count.emergencyAlerts}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-bg-card border border-border text-center">
                <p className="text-text-muted text-[11px]">Incidents Documented</p>
                <p className="text-lg font-bold text-white mt-1">
                  {selectedUser._count.incidentRecords}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-bg-card border border-border text-center">
                <p className="text-text-muted text-[11px]">Trusted Contacts</p>
                <p className="text-lg font-bold text-primary-light mt-1">
                  {selectedUser._count.trustedContacts}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-bg-card border border-border text-center">
                <p className="text-text-muted text-[11px]">Gemini AI Inquiries</p>
                <p className="text-lg font-bold text-secondary-light mt-1">
                  {selectedUser._count.geminiUsage}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-text-muted italic text-center pt-2">
              🛡️ Privacy Safeguard: Private incident logs, uploaded evidence, and AI dialogues are strictly inaccessible to administrator accounts.
            </p>
          </div>
        )}
      </Modal>

      {/* Change Status Confirmation Modal */}
      <Modal
        isOpen={!!statusModalUser}
        onClose={() => setStatusModalUser(null)}
        title="Confirm Account Status Change"
        description={`Modify authorization status for ${statusModalUser?.name}`}
        size="sm"
        footer={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setStatusModalUser(null)}>
              Cancel
            </Button>
            <Button
              variant={targetStatus === 'SUSPENDED' ? 'danger' : 'primary'}
              size="sm"
              onClick={handleStatusChange}
              isLoading={isUpdatingStatus}
            >
              Confirm {targetStatus}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-text-secondary">
            Are you sure you want to change the status of <strong>{statusModalUser?.email}</strong> to{' '}
            <span className="font-bold text-text-primary">{targetStatus}</span>?
          </p>
          {targetStatus === 'SUSPENDED' && (
            <div className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-xs">
              ⚠️ Suspending an account will immediately invalidate all active JWT tokens and restrict access to the SafeSpace user application.
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
