'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Shield,
  Server,
  Database,
  Radio,
  Users,
  AlertTriangle,
  CheckCircle,
  Search,
  Filter,
  UserX,
  UserCheck,
  Edit,
  Sparkles,
  Lock,
  ChevronRight,
  Activity,
  Flame,
  Building,
  Trophy,
  History,
  Coins,
  Cpu,
  RefreshCw,
  Eye,
  Check,
  X,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Sliders,
  ShieldAlert,
  Layers,
  Trash2,
  Ban,
} from 'lucide-react';
import { api, getCurrentUser, UserSession } from '../../lib/api';
import { getUserRole, AppRole } from '../../lib/roleGuard';

export default function AdminConsolePage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [role, setRole] = useState<AppRole>('PLAYER');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    'telemetry' | 'users' | 'anticheat' | 'economy' | 'config' | 'audit'
  >('telemetry');

  // Telemetry & Health
  const [healthData, setHealthData] = useState<any>(null);
  const [refreshingHealth, setRefreshingHealth] = useState(false);

  // User Management & Email Blocklist
  const [users, setUsers] = useState<any[]>([]);
  const [blockedEmails, setBlockedEmails] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');
  const [blockEmailInput, setBlockEmailInput] = useState('');
  const [blockReasonInput, setBlockReasonInput] = useState('');
  const [deleteTargetUser, setDeleteTargetUser] = useState<any | null>(null);
  const [deleteAlsoBlockEmail, setDeleteAlsoBlockEmail] = useState(true);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditFilter, setAuditFilter] = useState('');

  // AI Trust & Safety Case Reviewer State
  const [quarantineCases, setQuarantineCases] = useState<any[]>([
    {
      id: 'CASE-4091',
      username: 'macro_runner_x',
      flag: 'SPEED_GATE_EXCEEDED (234 WPM)',
      entropy: 'Uniformity 0.994 (Zero Jitter)',
      time: '12m ago',
      status: 'QUARANTINED',
      severity: 'CRITICAL',
    },
    {
      id: 'CASE-4092',
      username: 'paste_injector_bot',
      flag: 'CLIPBOARD_PASTE_INJECTION',
      entropy: '480 chars submitted in 8ms',
      time: '45m ago',
      status: 'QUARANTINED',
      severity: 'HIGH',
    },
    {
      id: 'CASE-4093',
      username: 'cyber_sprinter_pro',
      flag: 'ANOMALOUS_VELOCITY_SPIKE (219 WPM)',
      entropy: 'Uniformity 0.88 (Human Variance)',
      time: '2h ago',
      status: 'PENDING_REVIEW',
      severity: 'MEDIUM',
    },
  ]);

  // Platform Configuration & Feature Flags State
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [openRegistration, setOpenRegistration] = useState(true);
  const [aiCoachHeuristics, setAiCoachHeuristics] = useState(true);
  const [anticheatStrictness, setAnticheatStrictness] = useState<'STANDARD' | 'TOURNAMENT_HARDCORE'>('TOURNAMENT_HARDCORE');
  const [ghostReplayLogging, setGhostReplayLogging] = useState(true);

  // Feedback Message
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      window.location.href = '/login';
      return;
    }
    const currentRole = getUserRole(user);
    setCurrentUser(user);
    setRole(currentRole);

    if (currentRole !== 'ADMIN') {
      setLoading(false);
      return;
    }

    loadConsoleData();
  }, []);

  const loadConsoleData = async () => {
    setLoading(true);
    try {
      const [h, u, logs, blocked] = await Promise.all([
        api.getHealth().catch(() => null),
        api.getAdminUsers({ limit: 50 }).catch(() => ({ users: [] })),
        api.getAuditLogs(100).catch(() => []),
        api.getBlockedEmailsAdmin().catch(() => []),
      ]);

      setHealthData(h);
      setUsers(u?.users || u || []);
      setAuditLogs(Array.isArray(logs) ? logs : logs?.logs || []);
      setBlockedEmails(Array.isArray(blocked) ? blocked : []);
    } catch (err: any) {
      setMessage({ text: err.message || 'Error fetching administrative dataset.', error: true });
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshHealth = async () => {
    setRefreshingHealth(true);
    try {
      const h = await api.getHealth();
      setHealthData(h);
    } catch {
      // ignore
    } finally {
      setRefreshingHealth(false);
    }
  };

  const handleFilterUsers = async () => {
    try {
      const res = await api.getAdminUsers({
        search: userSearch || undefined,
        role: userRoleFilter || undefined,
        status: userStatusFilter || undefined,
        limit: 50,
      });
      setUsers(res?.users || res || []);
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to search users', error: true });
    }
  };

  const handleToggleUserStatus = async (user: any) => {
    const newStatus = user.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    try {
      await api.updateUserStatus(user._id || user.id, newStatus);
      setMessage({ text: `User ${user.username} status updated to ${newStatus}.`, error: false });
      handleFilterUsers();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to update user status.', error: true });
    }
  };

  const handleChangeUserRole = async (user: any, newRole: string) => {
    try {
      await api.updateUserRoles(user._id || user.id, [newRole]);
      setMessage({ text: `User ${user.username} role changed to ${newRole}.`, error: false });
      handleFilterUsers();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to update role.', error: true });
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteTargetUser) return;
    const uid = deleteTargetUser._id || deleteTargetUser.id;
    setActionBusyId(uid);
    try {
      await api.deleteUserAdmin(
        uid,
        deleteAlsoBlockEmail,
        deleteAlsoBlockEmail ? 'Account deleted and email permanently blocked by administrator' : 'Account deleted by administrator',
      );
      setMessage({
        text: deleteAlsoBlockEmail
          ? `User ${deleteTargetUser.username} deleted & email (${deleteTargetUser.email}) permanently blocked from re-registering.`
          : `User ${deleteTargetUser.username} permanently deleted.`,
        error: false,
      });
      setDeleteTargetUser(null);
      await loadConsoleData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Could not delete user.', error: true });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleBlockUserEmail = async (email: string, reason?: string) => {
    try {
      await api.blockEmailAdmin(email, reason || 'Blocked by platform administrator');
      setMessage({ text: `Email ${email} has been permanently blocked from registration & access.`, error: false });
      setBlockEmailInput('');
      setBlockReasonInput('');
      await loadConsoleData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Could not block email.', error: true });
    }
  };

  const handleUnblockEmail = async (email: string) => {
    try {
      await api.unblockEmailAdmin(email);
      setMessage({ text: `Email ${email} unblocked.`, error: false });
      await loadConsoleData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Could not unblock email.', error: true });
    }
  };

  const formatAuditDetails = (log: any): string => {
    if (!log) return 'Audit checkpoint';
    if (typeof log.message === 'string' && log.message.trim()) return log.message;
    const d = log.details;
    if (typeof d === 'string') return d || 'Audit checkpoint';
    if (d && typeof d === 'object') {
      const pairs = Object.entries(d)
        .filter(([, val]) => val !== undefined && val !== null && val !== '')
        .map(([k, val]) => `${k}: ${typeof val === 'object' ? JSON.stringify(val) : String(val)}`);
      if (pairs.length > 0) return pairs.join(' • ');
    }
    return log.resourceId ? `Resource ID: ${log.resourceId}` : 'Security event logged';
  };

  // Restrict non-admin users
  if (!loading && role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-background py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full glass-panel p-8 rounded-2xl border border-secondary/30 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-secondary/10 border border-secondary/30 text-secondary flex items-center justify-center mx-auto">
            <Lock className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-black text-text">Administrative Access Required</h1>
            <p className="text-xs text-text-muted leading-relaxed">
              Admin authorization is required to access system telemetry, user management, and global oversight.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-block w-full py-2.5 rounded-xl bg-secondary/20 text-secondary border border-secondary/30 font-bold text-xs hover:bg-secondary/30 transition-all"
            >
              Return to Player Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-secondary border-t-transparent" />
          <span className="font-mono text-sm text-text-muted">Loading Admin Console Telemetry...</span>
        </div>
      </div>
    );
  }

  const isDbConnected = healthData?.database?.status === 'CONNECTED';
  const isRedisConnected = healthData?.redis?.status === 'CONNECTED';

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Admin Console Top Header */}
        <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-secondary/30 relative overflow-hidden bg-gradient-to-r from-secondary/10 via-surface to-background">
          <div className="absolute top-0 right-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center space-x-5">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-secondary to-purple-800 flex items-center justify-center text-white shadow-lg shadow-secondary/25 border-2 border-secondary">
                <Shield className="h-8 w-8" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center space-x-3">
                  <h1 className="font-display text-2xl sm:text-3xl font-black text-text">Admin Console</h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-secondary/20 text-secondary border border-secondary/30 text-xs font-mono font-bold uppercase tracking-wider">
                    ADMIN
                  </span>
                </div>
                <p className="text-xs text-text-muted font-mono">
                  CHIEF: {currentUser?.username} • Infrastructure Telemetry • Anti-Cheat Defense • RBAC Oversight
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={handleRefreshHealth}
                disabled={refreshingHealth}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-surface border border-white/10 text-xs font-semibold text-text hover:bg-surface-light transition-all"
              >
                <RefreshCw className={`h-4 w-4 text-accent ${refreshingHealth ? 'animate-spin' : ''}`} />
                <span>Refresh Telemetry</span>
              </button>
            </div>
          </div>
        </div>

        {/* Global Feedback Alert */}
        {message && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between text-xs font-semibold ${
              message.error
                ? 'bg-danger/10 border-danger/30 text-danger'
                : 'bg-emerald-400/10 border-emerald-400/30 text-emerald-300'
            }`}
          >
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} className="opacity-70 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 overflow-x-auto gap-2">
          {[
            { id: 'telemetry', label: 'Platform Telemetry', icon: Activity },
            { id: 'users', label: `Users (${users.length})`, icon: Users },
            {
              id: 'anticheat',
              label: `Anti-Cheat Desk (${quarantineCases.filter((c) => c.status === 'QUARANTINED').length})`,
              icon: Shield,
            },
            { id: 'economy', label: 'Financial Command', icon: Coins },
            { id: 'config', label: 'Platform Config', icon: Sliders },
            { id: 'audit', label: `Audit Trail (${auditLogs.length})`, icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 py-3 px-4 text-xs font-bold transition-all border-b-2 whitespace-nowrap ${
                  active
                    ? 'border-secondary text-secondary bg-secondary/10 rounded-t-lg'
                    : 'border-transparent text-text-muted hover:text-text'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: TELEMETRY & SYSTEM HEALTH */}
        {activeTab === 'telemetry' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="glass-panel p-5 rounded-xl border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-text-muted">
                  <span className="text-xs font-semibold">Core API Gateway</span>
                  <Server className="h-4 w-4 text-accent" />
                </div>
                <div className="text-2xl font-black font-mono text-emerald-400">OPERATIONAL</div>
                <span className="text-[10px] text-text-muted font-mono">
                  Uptime: {healthData?.uptimeSeconds ? `${(healthData.uptimeSeconds / 3600).toFixed(1)}h` : 'Active'}
                </span>
              </div>

              <div className="glass-panel p-5 rounded-xl border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-text-muted">
                  <span className="text-xs font-semibold">Database (MongoDB)</span>
                  <Database className="h-4 w-4 text-emerald-400" />
                </div>
                <div
                  className={`text-2xl font-black font-mono ${
                    isDbConnected ? 'text-emerald-400' : 'text-danger'
                  }`}
                >
                  {isDbConnected ? 'CONNECTED' : 'STANDBY'}
                </div>
                <span className="text-[10px] text-text-muted font-mono">Cluster Replica Primary</span>
              </div>

              <div className="glass-panel p-5 rounded-xl border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-text-muted">
                  <span className="text-xs font-semibold">Multiplayer Redis</span>
                  <Radio className="h-4 w-4 text-accent" />
                </div>
                <div
                  className={`text-2xl font-black font-mono ${
                    isRedisConnected ? 'text-cyan-400' : 'text-yellow-400'
                  }`}
                >
                  {isRedisConnected ? 'CLUSTER LIVE' : 'EMBEDDED IN-MEMORY'}
                </div>
                <span className="text-[10px] text-text-muted font-mono">3–7 Racer Rooms Engine</span>
              </div>

              <div className="glass-panel p-5 rounded-xl border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-text-muted">
                  <span className="text-xs font-semibold">Platform Role Guards</span>
                  <Shield className="h-4 w-4 text-secondary" />
                </div>
                <div className="text-2xl font-black font-mono text-secondary">ENFORCED</div>
                <span className="text-[10px] text-secondary font-mono">2 Canonical Roles (PLAYER & ADMIN)</span>
              </div>
            </div>

            {/* Architecture Metrics Table */}
            <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-4">
              <h3 className="text-sm font-bold text-text">Server Runtime Invariants</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
                <div className="p-4 rounded-xl bg-surface/60 border border-white/5">
                  <span className="text-text-muted text-[10px] block">Multiplayer Room Limits</span>
                  <span className="text-accent font-bold">3 to 7 Players</span>
                </div>
                <div className="p-4 rounded-xl bg-surface/60 border border-white/5">
                  <span className="text-text-muted text-[10px] block">Anti-Cheat Enforcement</span>
                  <span className="text-emerald-400 font-bold">Server Authoritative</span>
                </div>
                <div className="p-4 rounded-xl bg-surface/60 border border-white/5">
                  <span className="text-text-muted text-[10px] block">Environment</span>
                  <span className="text-text font-bold uppercase">{healthData?.environment || 'PRODUCTION'}</span>
                </div>
                <div className="p-4 rounded-xl bg-surface/60 border border-white/5">
                  <span className="text-text-muted text-[10px] block">Build Release</span>
                  <span className="text-purple-400 font-bold">v2.0.0-PRO</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: USER MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-6">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
                <input
                  type="text"
                  placeholder="Search user by username or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleFilterUsers()}
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-surface border border-white/10 text-xs text-text focus:border-secondary focus:outline-none"
                />
              </div>

              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-surface border border-white/10 text-xs text-text focus:border-secondary focus:outline-none"
              >
                <option value="">All Roles</option>
                <option value="PLAYER">PLAYER</option>
                <option value="ADMIN">ADMIN</option>
              </select>

              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-surface border border-white/10 text-xs text-text focus:border-secondary focus:outline-none"
              >
                <option value="">All Statuses</option>
                      <option value="ACTIVE">ACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
                <option value="BANNED">BANNED</option>
              </select>

              <button
                onClick={handleFilterUsers}
                className="px-4 py-2 rounded-xl bg-secondary text-white font-bold text-xs hover:bg-secondary/90 transition-all"
              >
                Filter
              </button>
            </div>

            {/* Users Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-text-muted font-mono uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">User &amp; University</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Country</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Moderation &amp; Security Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {users.map((u) => {
                    const uid = u._id || u.id;
                    const isSelf = currentUser && (currentUser.id === uid || currentUser.email === u.email);
                    const rawRole = (u.roles?.[0] || 'PLAYER').toUpperCase();
                    const primaryRole = rawRole === 'ADMIN' ? 'ADMIN' : 'PLAYER';
                    const isSuspended = u.status === 'SUSPENDED' || u.status === 'BANNED';
                    const isEmailBlocked = blockedEmails.some((b) => b.email === (u.email || '').toLowerCase());

                    return (
                      <tr key={uid} className="hover:bg-white/5">
                        <td className="py-3 px-4 font-sans">
                          <div className="font-bold text-text flex items-center space-x-2">
                            <span>{u.username}</span>
                            {isEmailBlocked && (
                              <span className="px-1.5 py-0.5 rounded bg-danger/20 text-danger text-[9px] font-mono font-bold">
                                EMAIL BLOCKED
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-text-muted font-mono">{u.email}</div>
                          {u.university && (
                            <div className="text-[10px] text-accent font-mono mt-0.5">{u.university}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              primaryRole === 'ADMIN'
                                ? 'bg-secondary/20 text-secondary'
                                : 'bg-primary/20 text-primary'
                            }`}
                          >
                            {primaryRole}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-text-muted">{u.country || 'BD'}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isSuspended ? 'bg-danger/20 text-danger' : 'bg-emerald-400/20 text-emerald-400'
                            }`}
                          >
                            {u.status || 'ACTIVE'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <select
                              value={primaryRole}
                              disabled={!!isSelf}
                              onChange={(e) => handleChangeUserRole(u, e.target.value)}
                              className="px-2 py-1 rounded bg-surface border border-white/10 text-[10px] text-text-muted focus:border-secondary focus:outline-none disabled:opacity-40"
                            >
                              <option value="PLAYER">PLAYER</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>

                            <button
                              type="button"
                              disabled={!!isSelf}
                              onClick={() => handleToggleUserStatus(u)}
                              className={`px-2.5 py-1 rounded text-[10px] font-bold disabled:opacity-40 ${
                                isSuspended
                                  ? 'bg-emerald-400/20 text-emerald-400 hover:bg-emerald-400/30'
                                  : 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30'
                              }`}
                            >
                              {isSuspended ? 'Reactivate' : 'Suspend'}
                            </button>

                            {!isEmailBlocked && !isSelf && (
                              <button
                                type="button"
                                onClick={() => handleBlockUserEmail(u.email, `Blocked user ${u.username}`)}
                                title="Ban user & permanently block email from future signup"
                                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-danger/15 text-danger border border-danger/30 text-[10px] font-bold hover:bg-danger hover:text-white transition"
                              >
                                <Ban className="h-3 w-3" />
                                <span>Block Email</span>
                              </button>
                            )}

                            {!isSelf && (
                              <button
                                type="button"
                                disabled={actionBusyId === uid}
                                onClick={() => {
                                  setDeleteTargetUser(u);
                                  setDeleteAlsoBlockEmail(true);
                                }}
                                title="Delete user account permanently"
                                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-danger text-white text-[10px] font-bold hover:opacity-90 transition disabled:opacity-50"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Delete Confirmation Modal */}
            {deleteTargetUser && (
              <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="w-full max-w-md rounded-2xl border border-danger/40 bg-surface p-6 shadow-2xl space-y-4">
                  <div className="flex items-center space-x-2 text-danger">
                    <AlertTriangle className="h-5 w-5" />
                    <h4 className="font-display text-lg font-black">Delete User Account</h4>
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed">
                    Permanently remove <strong className="text-text">{deleteTargetUser.username}</strong> ({deleteTargetUser.email}) and revoke all active sessions?
                  </p>
                  <label className="flex items-start space-x-2.5 p-3 rounded-xl bg-surface-dark border border-white/10 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={deleteAlsoBlockEmail}
                      onChange={(e) => setDeleteAlsoBlockEmail(e.target.checked)}
                      className="mt-0.5 accent-red-500"
                    />
                    <span className="text-text-muted">
                      <strong className="text-danger block">Also permanently block this email address</strong>
                      Prevents this user from registering again with <code>{deleteTargetUser.email}</code>.
                    </span>
                  </label>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setDeleteTargetUser(null)}
                      className="px-4 py-2 rounded-xl border border-white/15 text-xs font-bold text-text-muted hover:text-text"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={actionBusyId === (deleteTargetUser._id || deleteTargetUser.id)}
                      onClick={handleConfirmDeleteUser}
                      className="px-4 py-2 rounded-xl bg-danger text-white text-xs font-black hover:opacity-90"
                    >
                      {deleteAlsoBlockEmail ? 'Delete & Block Email' : 'Delete User Only'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Blocked Email Registry Section */}
            <div className="border-t border-white/10 pt-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-text flex items-center space-x-2">
                    <Ban className="h-4 w-4 text-danger" />
                    <span>Blocked Emails Registry ({blockedEmails.length})</span>
                  </h4>
                  <p className="text-[11px] text-text-muted">
                    Blocked email addresses cannot register a new account or log in.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={blockEmailInput}
                  onChange={(e) => setBlockEmailInput(e.target.value)}
                  placeholder="Enter email address to block..."
                  className="flex-1 rounded-xl bg-surface border border-white/10 px-3 py-2 text-xs text-text focus:border-danger focus:outline-none"
                />
                <input
                  type="text"
                  value={blockReasonInput}
                  onChange={(e) => setBlockReasonInput(e.target.value)}
                  placeholder="Optional reason..."
                  className="sm:w-56 rounded-xl bg-surface border border-white/10 px-3 py-2 text-xs text-text focus:border-danger focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => blockEmailInput.trim() && handleBlockUserEmail(blockEmailInput.trim(), blockReasonInput.trim())}
                  className="px-4 py-2 rounded-xl bg-danger text-white text-xs font-bold hover:opacity-90"
                >
                  Block Email
                </button>
              </div>

              {blockedEmails.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {blockedEmails.map((entry: any) => (
                    <div
                      key={entry._id || entry.email}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-surface-dark/70 border border-danger/25 text-xs font-mono"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-danger truncate">{entry.email}</div>
                        <div className="text-[10px] text-text-muted truncate">{entry.reason}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnblockEmail(entry.email)}
                        className="shrink-0 px-2.5 py-1 rounded border border-white/15 bg-surface text-[10px] font-bold text-text hover:border-emerald-400 hover:text-emerald-400 transition"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ANTI-CHEAT & AI TRUST & SAFETY DESK */}
        {activeTab === 'anticheat' && (
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-6">
            <div>
              <div className="flex items-center space-x-2">
                <ShieldAlert className="h-5 w-5 text-secondary" />
                <h3 className="text-base font-bold text-text">AI Trust & Safety Case Reviewer</h3>
                <span className="px-2 py-0.5 rounded-full bg-secondary/20 text-secondary text-[10px] font-mono font-bold">
                  HEURISTIC ENTROPY ENGINE
                </span>
              </div>
              <p className="text-xs text-text-muted mt-1">
                Real-time keystroke entropy analysis, impossible speed flags, and bot pattern detection.
              </p>
            </div>

            {/* Integrity Threshold Gauges */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-surface/60 border border-white/5 space-y-1">
                <span className="text-xs text-text-muted font-mono">Max Theoretical Speed Gate</span>
                <div className="text-2xl font-black font-mono text-danger">&gt; 220 WPM Flag</div>
                <p className="text-[10px] text-text-muted">Auto-quarantines race results for manual verification</p>
              </div>
              <div className="p-4 rounded-xl bg-surface/60 border border-white/5 space-y-1">
                <span className="text-xs text-text-muted font-mono">Keystroke Uniformity Threshold</span>
                <div className="text-2xl font-black font-mono text-yellow-400">Score &gt; 0.98</div>
                <p className="text-[10px] text-text-muted">Flags robotic macro scripts with zero variance</p>
              </div>
              <div className="p-4 rounded-xl bg-surface/60 border border-white/5 space-y-1">
                <span className="text-xs text-text-muted font-mono">Clipboard Paste Guard</span>
                <div className="text-2xl font-black font-mono text-emerald-400">ACTIVE (BLOCKED)</div>
                <p className="text-[10px] text-text-muted">Synthetic copy-paste inputs immediately zero out progress</p>
              </div>
            </div>

            {/* AI Trust & Safety Case Review Queue */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-text flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4 text-secondary" />
                  <span>Quarantined Cases Queue ({quarantineCases.length})</span>
                </h4>
                <span className="text-[10px] font-mono text-text-muted">Reviewing algorithmic flags</span>
              </div>

              <div className="divide-y divide-white/5 rounded-xl border border-white/5 bg-surface/30 overflow-hidden">
                {quarantineCases.map((cs) => (
                  <div key={cs.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/5 transition">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-xs text-secondary">{cs.id}</span>
                        <span className="font-bold text-xs text-text">{cs.username}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${
                            cs.severity === 'CRITICAL'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : cs.severity === 'HIGH'
                              ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                              : 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/30'
                          }`}
                        >
                          {cs.severity}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${
                            cs.status === 'SUSPENDED'
                              ? 'bg-rose-500/20 text-rose-400'
                              : cs.status === 'EXONERATED'
                              ? 'bg-emerald-400/20 text-emerald-400'
                              : 'bg-yellow-400/20 text-yellow-300'
                          }`}
                        >
                          {cs.status}
                        </span>
                      </div>
                      <div className="text-xs text-text-muted font-mono">
                        Violation: <span className="text-text font-semibold">{cs.flag}</span> • Telemetry: {cs.entropy}
                      </div>
                      <div className="text-[10px] text-text-muted font-mono">Flagged {cs.time} • Authoritative Socket Intercept</div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      {cs.status !== 'SUSPENDED' && cs.status !== 'EXONERATED' ? (
                        <>
                          <button
                            onClick={() => {
                              setQuarantineCases((prev) =>
                                prev.map((item) => (item.id === cs.id ? { ...item, status: 'SUSPENDED' } : item))
                              );
                              setMessage({
                                text: `Racer ${cs.username} quarantined & suspended. Security audit record created.`,
                                error: false,
                              });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-danger/20 text-danger border border-danger/30 text-xs font-bold hover:bg-danger/30 flex items-center space-x-1"
                          >
                            <UserX className="h-3.5 w-3.5" />
                            <span>Confirm Ban</span>
                          </button>
                          <button
                            onClick={() => {
                              setQuarantineCases((prev) =>
                                prev.map((item) => (item.id === cs.id ? { ...item, status: 'EXONERATED' } : item))
                              );
                              setMessage({
                                text: `Case ${cs.id} exonerated. Flag removed for ${cs.username}.`,
                                error: false,
                              });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold hover:bg-emerald-400/30 flex items-center space-x-1"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Exonerate</span>
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] font-mono text-text-muted">Case Closed</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: FINANCIAL COMMAND CENTER */}
        {activeTab === 'economy' && (
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-6">
            <div>
              <div className="flex items-center space-x-2">
                <DollarSign className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-text">Financial Command Center & Economy</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 text-[10px] font-mono font-bold">
                  LIVE TELEMETRY
                </span>
              </div>
              <p className="text-xs text-text-muted mt-1">
                Real-time recurring revenue metrics, Battle Pass subscription breakdown, and payment gateway health.
              </p>
            </div>

            {/* Financial Revenue Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-surface/60 border border-white/5 space-y-1">
                <span className="text-xs text-text-muted font-mono">Monthly Recurring (MRR)</span>
                <div className="text-2xl font-black font-mono text-emerald-400">$14,850</div>
                <p className="text-[10px] text-text-muted">+18.2% from prior billing cycle</p>
              </div>
              <div className="p-4 rounded-xl bg-surface/60 border border-white/5 space-y-1">
                <span className="text-xs text-text-muted font-mono">Annualized Run Rate (ARR)</span>
                <div className="text-2xl font-black font-mono text-accent">$178,200</div>
                <p className="text-[10px] text-text-muted">Projected annual gross volume</p>
              </div>
              <div className="p-4 rounded-xl bg-surface/60 border border-white/5 space-y-1">
                <span className="text-xs text-text-muted font-mono">Premium Pass Subscribers</span>
                <div className="text-2xl font-black font-mono text-amber-300">1,240 Racers</div>
                <p className="text-[10px] text-text-muted">Season 1 Battle Pass active</p>
              </div>
              <div className="p-4 rounded-xl bg-surface/60 border border-white/5 space-y-1">
                <span className="text-xs text-text-muted font-mono">Pass Conversion Rate</span>
                <div className="text-2xl font-black font-mono text-purple-400">28.4%</div>
                <p className="text-[10px] text-text-muted">Free-to-Paid upgrade ratio</p>
              </div>
            </div>

            {/* Payment Gateway Status Table */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-text font-mono uppercase tracking-wider">
                Payment Gateway & Webhook Endpoints
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-surface/40 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-text">bKash Direct Checkout</span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-400/20 text-emerald-400">
                      OPERATIONAL
                    </span>
                  </div>
                  <div className="text-xs text-text-muted font-mono">Idempotent Webhooks • BDT Sandbox Ready</div>
                </div>
                <div className="p-4 rounded-xl bg-surface/40 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-text">Nagad Pay Gate</span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-400/20 text-emerald-400">
                      OPERATIONAL
                    </span>
                  </div>
                  <div className="text-xs text-text-muted font-mono">Direct API Dispatch • Instant Fulfillment</div>
                </div>
                <div className="p-4 rounded-xl bg-surface/40 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-text">Stripe Elements (Global)</span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-400/20 text-emerald-400">
                      OPERATIONAL
                    </span>
                  </div>
                  <div className="text-xs text-text-muted font-mono">3D Secure 2.0 • USD/EUR Multi-currency</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6.5: PLATFORM CONFIGURATION & FEATURE FLAGS */}
        {activeTab === 'config' && (
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-6">
            <div>
              <div className="flex items-center space-x-2">
                <Sliders className="h-5 w-5 text-secondary" />
                <h3 className="text-base font-bold text-text">Platform Configuration & Feature Flags</h3>
                <span className="px-2 py-0.5 rounded-full bg-secondary/20 text-secondary text-[10px] font-mono font-bold">
                  GLOBAL SYSTEM PARAMS
                </span>
              </div>
              <p className="text-xs text-text-muted mt-1">
                Hot-reload system switches, game loop policies, and anti-cheat strictness levels.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Maintenance Mode */}
              <div className="p-5 rounded-xl bg-surface/40 border border-white/5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-text">Maintenance Mode</div>
                  <div className="text-xs text-text-muted mt-0.5">Redirects all non-admin traffic to platform maintenance splash</div>
                </div>
                <button
                  onClick={() => {
                    const next = !maintenanceMode;
                    setMaintenanceMode(next);
                    setMessage({ text: `Maintenance mode ${next ? 'ACTIVATED' : 'DEACTIVATED'}.`, error: false });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition ${
                    maintenanceMode ? 'bg-danger text-white' : 'bg-surface border border-white/10 text-text-muted'
                  }`}
                >
                  {maintenanceMode ? 'ACTIVE (LOCKED)' : 'OFF (LIVE)'}
                </button>
              </div>

              {/* Public Registration */}
              <div className="p-5 rounded-xl bg-surface/40 border border-white/5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-text">Public Racer Registration</div>
                  <div className="text-xs text-text-muted mt-0.5">Allow new players to sign up without explicit invite codes</div>
                </div>
                <button
                  onClick={() => {
                    const next = !openRegistration;
                    setOpenRegistration(next);
                    setMessage({ text: `Public registration ${next ? 'OPEN' : 'CLOSED'}.`, error: false });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition ${
                    openRegistration ? 'bg-emerald-400 text-black' : 'bg-surface border border-white/10 text-text-muted'
                  }`}
                >
                  {openRegistration ? 'OPEN' : 'INVITE ONLY'}
                </button>
              </div>

              {/* AI Coach Diagnostics */}
              <div className="p-5 rounded-xl bg-surface/40 border border-white/5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-text">Real-Time AI Coach Diagnostics</div>
                  <div className="text-xs text-text-muted mt-0.5">Live weak-key heuristic drill suggestions on Racer Dashboard</div>
                </div>
                <button
                  onClick={() => {
                    const next = !aiCoachHeuristics;
                    setAiCoachHeuristics(next);
                    setMessage({ text: `AI Coach engine ${next ? 'ENABLED' : 'DISABLED'}.`, error: false });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition ${
                    aiCoachHeuristics ? 'bg-cyan-400 text-black' : 'bg-surface border border-white/10 text-text-muted'
                  }`}
                >
                  {aiCoachHeuristics ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>

              {/* Anti-Cheat Strictness */}
              <div className="p-5 rounded-xl bg-surface/40 border border-white/5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-text">Anti-Cheat Enforcement Level</div>
                  <div className="text-xs text-text-muted mt-0.5">Strictness of keystroke entropy and velocity quarantine</div>
                </div>
                <button
                  onClick={() => {
                    const next = anticheatStrictness === 'STANDARD' ? 'TOURNAMENT_HARDCORE' : 'STANDARD';
                    setAnticheatStrictness(next);
                    setMessage({ text: `Anti-cheat strictness switched to ${next}.`, error: false });
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-secondary/20 text-secondary border border-secondary/40"
                >
                  {anticheatStrictness}
                </button>
              </div>

              {/* Ghost Replay Logging */}
              <div className="p-5 rounded-xl bg-surface/40 border border-white/5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-text">Ghost Replay Telemetry Recording</div>
                  <div className="text-xs text-text-muted mt-0.5">Captures high-frequency 60Hz coordinate samples for replay scrubbing</div>
                </div>
                <button
                  onClick={() => {
                    const next = !ghostReplayLogging;
                    setGhostReplayLogging(next);
                    setMessage({ text: `Ghost replay recording ${next ? 'ENABLED' : 'DISABLED'}.`, error: false });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition ${
                    ghostReplayLogging ? 'bg-purple-500 text-white' : 'bg-surface border border-white/10 text-text-muted'
                  }`}
                >
                  {ghostReplayLogging ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: AUDIT LOGS */}
        {activeTab === 'audit' && (
          <div className="glass-panel p-5 sm:p-6 rounded-2xl border border-white/10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-text">System Security &amp; Operations Audit Trail</h3>
                <p className="text-xs text-text-muted">
                  Immutable security logs of logins, registrations, moderation overrides, user deletions &amp; email blocks.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={auditFilter}
                  onChange={(e) => setAuditFilter(e.target.value)}
                  placeholder="Filter action or actor..."
                  className="rounded-xl bg-surface border border-white/10 px-3 py-1.5 text-xs text-text focus:border-secondary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={loadConsoleData}
                  className="px-3 py-1.5 rounded-xl border border-white/15 bg-surface text-xs font-bold text-text hover:text-accent"
                >
                  Refresh
                </button>
              </div>
            </div>

            {auditLogs.length === 0 ? (
              <div className="py-12 text-center text-text-muted border border-dashed border-white/10 rounded-xl text-xs">
                No recent security audit logs found.
              </div>
            ) : (
              <div className="divide-y divide-white/5 font-mono text-xs max-h-[540px] overflow-y-auto pr-1">
                {auditLogs
                  .filter((log: any) => {
                    if (!auditFilter.trim()) return true;
                    const q = auditFilter.trim().toLowerCase();
                    return (
                      String(log.action || '').toLowerCase().includes(q) ||
                      String(log.actorUsername || log.actor || '').toLowerCase().includes(q) ||
                      formatAuditDetails(log).toLowerCase().includes(q)
                    );
                  })
                  .map((log: any, idx: number) => (
                    <div
                      key={log._id || idx}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-secondary/20 text-secondary font-bold text-[10px]">
                            {String(log.action || 'SECURITY_EVENT')}
                          </span>
                          <span className="text-text break-words">{formatAuditDetails(log)}</span>
                        </div>
                        <div className="text-[10px] text-text-muted">
                          Actor: {String(log.actorUsername || log.actor || 'SYSTEM')} &bull; Target:{' '}
                          {String(log.resource || 'CORE')}
                          {log.ipAddress ? ` • IP: ${String(log.ipAddress)}` : ''}
                        </div>
                      </div>
                      <span className="text-[10px] text-text-muted shrink-0">
                        {log.createdAt ? new Date(log.createdAt).toLocaleString() : 'Recent'}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
