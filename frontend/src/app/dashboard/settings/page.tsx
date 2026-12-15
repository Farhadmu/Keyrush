'use client';

import React, { useState, useEffect } from 'react';
import { api, clearAuthSession, getCurrentUser, setAuthSession, getAuthToken } from '../../../lib/api';
import { disconnectRacingSocket } from '../../../lib/socket';
import { Smartphone, Monitor, CheckCircle2, AlertTriangle, Trash2, Upload, User } from 'lucide-react';

export default function SettingsPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [twoFactorSetup, setTwoFactorSetup] = useState<any>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const [userRes, sessRes, dashRes] = await Promise.all([
        api.me(),
        api.getSessions().catch(() => []),
        api.getMyDashboard().catch(() => null),
      ]);
      setTwoFactorEnabled(userRes?.user?.twoFactorEnabled || false);
      setSessions(sessRes || []);
      setAvatarUrl(dashRes?.profile?.avatarUrl || '');
    } catch (e) {}
    setLoading(false);
  };

  const handleSettingsAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setSavingAvatar(true);
    setErrorMsg('');

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = async () => {
        try {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          const minSide = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, size, size);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

          const res = await api.updateProfile({ avatarUrl: dataUrl });
          setAvatarUrl(dataUrl);
          const token = getAuthToken();
          const cur = getCurrentUser();
          if (token && cur) {
            setAuthSession({ ...cur, avatarUrl: res?.profile?.avatarUrl || dataUrl }, token);
          }
          setMsg('Profile picture uploaded and saved!');
          setTimeout(() => setMsg(''), 4000);
        } catch (err: any) {
          setErrorMsg(err.message || 'Could not upload profile photo.');
        } finally {
          setSavingAvatar(false);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteMyAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setErrorMsg('Please type DELETE to confirm permanent account deletion.');
      return;
    }
    setDeletingAccount(true);
    try {
      await api.deleteMyAccount(deletePassword);
      disconnectRacingSocket();
      clearAuthSession();
      window.location.href = '/';
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete account. Please verify your password.');
      setDeletingAccount(false);
    }
  };

  const handleStart2Fa = async () => {
    try {
      const res = await api.setup2Fa();
      setTwoFactorSetup(res);
    } catch (err: any) {
      alert(err.message || 'Could not initiate 2FA setup');
    }
  };

  const handleConfirm2Fa = async () => {
    try {
      await api.enable2Fa(verificationCode);
      setTwoFactorEnabled(true);
      setTwoFactorSetup(null);
      setMsg('Two-Factor Authentication enabled successfully!');
      setTimeout(() => setMsg(''), 4000);
    } catch (err: any) {
      alert(err.message || 'Invalid 2FA code');
    }
  };

  const handleRevokeSession = async (id: string) => {
    try {
      await api.revokeSession(id);
      setSessions(sessions.filter((s) => s._id !== id));
    } catch (err: any) {
      alert(err.message || 'Could not revoke session');
    }
  };

  const handleLogoutAll = async () => {
    if (!confirm('Log out from all active sessions? You will need to log in again.')) return;
    try {
      await api.logoutAll();
      window.location.href = '/login';
    } catch (err: any) {
      alert(err.message || 'Failed to logout from all sessions');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-black font-display text-text">Account Security & Sessions</h1>
          <p className="text-xs text-text-muted">Manage multi-factor authentication, active devices, and session security.</p>
        </div>

        {msg && (
          <div className="flex items-center space-x-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{msg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center space-x-2 p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Quick Profile Picture Upload inside Settings */}
        <div className="glass-panel p-5 sm:p-6 rounded-2xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <img
              src={avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
              alt="Profile Avatar"
              className="w-16 h-16 rounded-2xl object-cover border-2 border-accent/60 shrink-0"
            />
            <div>
              <h2 className="text-sm font-bold text-text flex items-center space-x-1.5">
                <User className="h-4 w-4 text-accent" />
                <span>Profile Picture</span>
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                Upload a new avatar photo directly from your device.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-accent text-black font-bold text-xs cursor-pointer hover:opacity-90 transition shrink-0">
            <Upload className="h-3.5 w-3.5" />
            <span>{savingAvatar ? 'Uploading...' : 'Change Photo'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={savingAvatar}
              onChange={handleSettingsAvatarUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* 2FA Section */}
        <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text">Two-Factor Authentication (2FA)</h2>
                <p className="text-xs text-text-muted">Require an authenticator app code during sensitive logins.</p>
              </div>
            </div>

            <span className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono ${twoFactorEnabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-text-muted'}`}>
              {twoFactorEnabled ? 'ENABLED' : 'DISABLED'}
            </span>
          </div>

          {!twoFactorEnabled && !twoFactorSetup && (
            <button
              onClick={handleStart2Fa}
              className="px-4 py-2 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary/90 transition-all"
            >
              Configure Authenticator App
            </button>
          )}

          {twoFactorSetup && (
            <div className="p-4 rounded-xl bg-surface border border-white/10 space-y-4">
              <div className="text-xs text-text-muted">
                Scan the secret or configure your authenticator app (Google Authenticator, Authy):
              </div>
              <div className="p-3 rounded-lg bg-background font-mono text-xs text-accent break-all select-all border border-white/5">
                Secret: {twoFactorSetup.secret}
              </div>
              <div className="flex items-center space-x-3">
                <input
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-background border border-white/10 text-text text-sm font-mono focus:outline-none focus:border-accent"
                />
                <button
                  onClick={handleConfirm2Fa}
                  className="px-4 py-2 rounded-lg bg-accent text-black font-bold text-xs hover:opacity-90"
                >
                  Verify & Enable
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Active Sessions */}
        <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-secondary/10 text-secondary border border-secondary/20">
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text">Active Devices & Sessions</h2>
                <p className="text-xs text-text-muted">Devices currently logged into your account.</p>
              </div>
            </div>

            <button
              onClick={handleLogoutAll}
              className="text-xs text-danger hover:underline font-semibold"
            >
              Log Out All Devices
            </button>
          </div>

          <div className="space-y-3">
            {sessions.map((sess) => (
              <div
                key={sess._id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-surface/60 border border-white/5"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <Monitor className="h-4 w-4 text-text-muted shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-text truncate">{sess.userAgent || 'Chrome Browser'}</div>
                    <div className="text-[10px] text-text-muted font-mono">
                      IP: {sess.ipAddress} • Last active: {new Date(sess.lastActiveAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleRevokeSession(sess._id)}
                  className="px-2.5 py-1 rounded bg-white/5 hover:bg-danger/20 hover:text-danger text-xs text-text-muted font-semibold transition-all shrink-0"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Danger Zone: Permanent Self Account Deletion */}
        <form onSubmit={handleDeleteMyAccount} className="glass-panel p-5 sm:p-6 rounded-2xl border border-danger/40 bg-danger/5 space-y-4">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 rounded-xl bg-danger/15 text-danger border border-danger/30 shrink-0">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-danger">Danger Zone — Delete My Account</h2>
              <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                Permanently delete your KEYRUSH account, profile, and active sessions. This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-text-muted mb-1">Confirm Current Password</label>
              <input
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3 py-2 rounded-xl bg-surface border border-white/10 text-xs text-text focus:border-danger focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-text-muted mb-1">Type DELETE to confirm</label>
              <input
                type="text"
                required
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3 py-2 rounded-xl bg-surface border border-white/10 text-xs font-mono text-text focus:border-danger focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={deletingAccount}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-danger text-white font-bold text-xs hover:opacity-90 disabled:opacity-50 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{deletingAccount ? 'Deleting Account...' : 'Permanently Delete My Account'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

