'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getCurrentUser, clearAuthSession, UserSession } from '../lib/api';
import { disconnectRacingSocket } from '../lib/socket';
import { getUserRole, AppRole } from '../lib/roleGuard';
import NotificationCenter from './NotificationCenter';
import GlobalInviteListener from './GlobalInviteListener';
import {
  Flag,
  Zap,
  LogOut,
  LogIn,
  UserPlus,
  Flame,
  LayoutDashboard,
  Shield,
  Menu,
  X,
  Bell,
  Car,
  Sparkles,
  Sun,
  Moon,
  User,
  Settings,
  ChevronDown,
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<UserSession | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [notificationCenterOpen, setNotificationCenterOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setUser(getCurrentUser());
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('keyrush_theme');
      const resolved = saved === 'light' ? 'light' : 'dark';
      setTheme(resolved);
      document.documentElement.classList.remove('light', 'dark');
      document.documentElement.classList.add(resolved);
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncAuth = () => setUser(getCurrentUser());
    const clearAuth = () => setUser(null);
    const onDocClick = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener('keyrush:auth-refreshed', syncAuth);
    window.addEventListener('keyrush:auth-cleared', clearAuth);
    document.addEventListener('mousedown', onDocClick);
    return () => {
      window.removeEventListener('keyrush:auth-refreshed', syncAuth);
      window.removeEventListener('keyrush:auth-cleared', clearAuth);
      document.removeEventListener('mousedown', onDocClick);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('keyrush_theme', next);
      document.documentElement.classList.remove('light', 'dark');
      document.documentElement.classList.add(next);
    }
  };

  const handleLogout = () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    disconnectRacingSocket();
    clearAuthSession();
    setUser(null);
    window.location.href = '/';
  };

  const role: AppRole = getUserRole(user);
  const isAdmin = role === 'ADMIN';

  // Strictly two-role navigation links (PLAYER & ADMIN)
  const navLinks = (() => {
    if (isAdmin) {
      return [
        { name: 'Admin Console', href: '/admin', icon: Shield },
        { name: 'Leaderboard', href: '/leaderboard', icon: Flag },
      ];
    }
    return [
      { name: 'Practice', href: '/practice', icon: Zap },
      { name: 'Multiplayer', href: '/multiplayer', icon: Flame },
      { name: '3D Garage', href: '/garage', icon: Car },
      { name: 'Battle Pass', href: '/battlepass', icon: Sparkles },
      { name: 'Leaderboard', href: '/leaderboard', icon: Flag },
    ];
  })();

  const dashboardHref = isAdmin ? '/admin' : '/dashboard';
  const dashboardLabel = isAdmin ? 'Admin Console' : 'Dashboard';

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/85 backdrop-blur-xl shadow-sm shadow-black/20">
        <div className="h-[2px] w-full bg-gradient-to-r from-primary via-accent to-secondary opacity-80" />
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center space-x-2 sm:space-x-2.5 group shrink-0">
            <div className="clip-esports-sm flex h-9 w-9 items-center justify-center bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/25 transition-transform group-hover:scale-105">
              <span className="font-display text-lg font-black italic text-white tracking-wider">K</span>
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-base sm:text-xl font-black tracking-wider text-text whitespace-nowrap">
                KEY<span className="text-accent text-glow-cyan">RUSH</span>
              </span>
              <span className="hidden sm:block text-[8px] sm:text-[9px] font-mono tracking-widest text-text-muted uppercase whitespace-nowrap mt-0.5">
                Esports Racing Grid
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`clip-esports-sm flex items-center space-x-1.5 px-2.5 xl:px-3 py-2 text-[11px] xl:text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                    isActive
                      ? 'border border-accent/40 bg-accent/15 text-accent shadow-sm shadow-accent/15'
                      : 'text-text-muted hover:bg-surface-light hover:text-text'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Theme + Notification Bell + Unified Account Dropdown + Mobile Menu */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            {/* Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center justify-center p-2 rounded-lg border border-white/10 bg-surface text-text-muted hover:text-accent hover:border-accent/40 transition-all"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Light or Dark Mode"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-primary" />
              )}
            </button>

            {/* Real-time Notification Bell */}
            {user && (
              <button
                type="button"
                onClick={() => setNotificationCenterOpen(true)}
                className="relative p-2 rounded-lg border border-white/10 bg-surface text-text-muted hover:text-accent hover:border-accent/40 transition-all"
                title="Notifications"
                aria-label="Open notifications"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent animate-pulse" />
              </button>
            )}

            {/* Unified Account Option (Login / Register OR Dashboard / Profile / Settings / Logout) */}
            <div ref={accountMenuRef} className="relative">
              {user ? (
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  aria-expanded={accountMenuOpen}
                  aria-label="Open account menu"
                  className="clip-esports-sm flex items-center space-x-2 border border-white/15 bg-surface px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-text hover:border-accent/50 transition-all max-w-[165px]"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.username}
                      className="h-6 w-6 rounded-md object-cover border border-accent/40 shrink-0"
                    />
                  ) : (
                    <div
                      className={`h-6 w-6 rounded-md flex items-center justify-center font-mono text-[10px] font-black text-white shrink-0 ${
                        isAdmin ? 'bg-secondary' : 'bg-gradient-to-br from-primary to-accent'
                      }`}
                    >
                      {user.username?.slice(0, 2).toUpperCase() || 'PL'}
                    </div>
                  )}
                  <span className="hidden sm:inline truncate font-bold text-text">{user.username}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-text-muted shrink-0 transition-transform ${
                      accountMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  aria-expanded={accountMenuOpen}
                  aria-label="Open login or register menu"
                  className="clip-esports-sm flex items-center space-x-1.5 bg-gradient-to-r from-primary to-accent px-3 sm:px-3.5 py-2 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-primary/25 hover:brightness-110 transition-all whitespace-nowrap"
                >
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span>Account</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                      accountMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}

              {/* Account Dropdown Menu */}
              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-white/15 bg-surface shadow-2xl overflow-hidden z-50 backdrop-blur-xl">
                  {user ? (
                    <>
                      <div className="px-4 py-3 border-b border-white/10 bg-surface-dark/60">
                        <div className="text-xs font-bold text-text truncate">{user.username}</div>
                        <div className="text-[10px] font-mono text-accent mt-0.5">
                          {isAdmin ? 'ADMIN CONSOLE' : `PLAYER #${user.id.slice(-4)}`}
                        </div>
                        {user.university && (
                          <div className="text-[10px] text-text-muted truncate mt-0.5">
                            {user.university}
                          </div>
                        )}
                      </div>

                      <div className="p-1.5 space-y-0.5 text-xs">
                        <Link
                          href={dashboardHref}
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center space-x-2.5 rounded-xl px-3 py-2 font-semibold text-text hover:bg-primary/15 hover:text-accent transition-colors"
                        >
                          {isAdmin ? (
                            <Shield className="h-4 w-4 text-secondary" />
                          ) : (
                            <LayoutDashboard className="h-4 w-4 text-accent" />
                          )}
                          <span>{dashboardLabel}</span>
                        </Link>

                        {!isAdmin && (
                          <>
                            <Link
                              href="/dashboard/profile"
                              onClick={() => setAccountMenuOpen(false)}
                              className="flex items-center space-x-2.5 rounded-xl px-3 py-2 font-semibold text-text-muted hover:bg-surface-light hover:text-text transition-colors"
                            >
                              <User className="h-4 w-4 text-primary" />
                              <span>Profile &amp; Photo</span>
                            </Link>
                            <Link
                              href="/dashboard/settings"
                              onClick={() => setAccountMenuOpen(false)}
                              className="flex items-center space-x-2.5 rounded-xl px-3 py-2 font-semibold text-text-muted hover:bg-surface-light hover:text-text transition-colors"
                            >
                              <Settings className="h-4 w-4 text-text-muted" />
                              <span>Settings &amp; Security</span>
                            </Link>
                          </>
                        )}

                        <div className="my-1 border-t border-white/10" />

                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center space-x-2.5 rounded-xl px-3 py-2 font-bold text-danger hover:bg-danger/15 transition-colors text-left"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>Log Out</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="p-2 space-y-1 text-xs">
                      <Link
                        href="/login"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center space-x-2.5 rounded-xl px-3 py-2.5 font-bold text-text hover:bg-surface-light transition-colors"
                      >
                        <LogIn className="h-4 w-4 text-accent" />
                        <span>Log In</span>
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center space-x-2.5 rounded-xl px-3 py-2.5 font-black text-white bg-gradient-to-r from-primary to-accent hover:brightness-110 transition-all"
                      >
                        <UserPlus className="h-4 w-4" />
                        <span>Create Racer Account</span>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Hamburger Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle mobile navigation"
              className="lg:hidden flex items-center justify-center p-2 rounded-lg border border-white/10 bg-surface text-text-muted hover:text-text"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-white/10 bg-surface/95 px-4 pt-2 pb-4 space-y-1 backdrop-blur-xl">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center space-x-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-primary/10 text-primary border border-primary/30'
                      : 'text-text-muted hover:bg-surface-light'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {/* Global Drawers & Listeners rendered outside header backdrop-filter so position:fixed covers full viewport */}
      <NotificationCenter
        isOpen={notificationCenterOpen}
        onClose={() => setNotificationCenterOpen(false)}
      />
      <GlobalInviteListener />
    </>
  );
}
