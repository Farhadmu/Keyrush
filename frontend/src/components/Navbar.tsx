'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getCurrentUser, clearAuthSession, UserSession } from '../lib/api';
import { disconnectRacingSocket } from '../lib/socket';
import { getUserRole, AppRole } from '../lib/roleGuard';
import CommandPalette from './CommandPalette';
import NotificationCenter from './NotificationCenter';
import GlobalInviteListener from './GlobalInviteListener';
import {
  Trophy,
  Users,
  Flag,
  Zap,
  LogOut,
  Flame,
  LayoutDashboard,
  Shield,
  Menu,
  X,
  Bell,
  Car,
  Sparkles,
  Award,
  Layers,
  Search,
  Command,
  Sun,
  Moon,
  Terminal,
  Cpu,
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<UserSession | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [notificationCenterOpen, setNotificationCenterOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    setUser(getCurrentUser());
    setMobileMenuOpen(false);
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
    window.addEventListener('keyrush:auth-refreshed', syncAuth);
    window.addEventListener('keyrush:auth-cleared', clearAuth);
    return () => {
      window.removeEventListener('keyrush:auth-refreshed', syncAuth);
      window.removeEventListener('keyrush:auth-cleared', clearAuth);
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
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/85 backdrop-blur-xl shadow-sm shadow-black/20">
      <div className="h-[2px] w-full bg-gradient-to-r from-primary via-accent to-secondary opacity-80" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center space-x-2.5 group shrink-0">
          <div className="clip-esports-sm flex h-9 w-9 items-center justify-center bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/25 transition-transform group-hover:scale-105">
            <span className="font-display text-lg font-black italic text-white tracking-wider">K</span>
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg sm:text-xl font-black tracking-wider text-text whitespace-nowrap">
              KEY<span className="text-accent text-glow-cyan">RUSH</span>
            </span>
            <span className="text-[9px] font-mono tracking-widest text-text-muted uppercase whitespace-nowrap mt-0.5">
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

        {/* User Account Controls */}
        <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
          {/* Engineering Profile Icon Button (/developer) */}
          <Link
            href="/developer"
            title="Software Engineer & Architect Dossier (Game Mode)"
            aria-label="Open Software Engineer Profile"
            className={`clip-esports-sm flex items-center space-x-1.5 px-2.5 py-2 border text-xs font-mono font-bold whitespace-nowrap transition-all ${
              pathname === '/developer'
                ? 'border-accent bg-accent text-black shadow-md shadow-accent/30'
                : 'border-accent/35 bg-accent/10 text-accent hover:bg-accent hover:text-black'
            }`}
          >
            <Terminal className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline text-[11px] tracking-wider">DEV</span>
          </Link>

          {/* Quick Search / Command Palette Pill */}
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden md:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-surface text-text-muted hover:text-text hover:border-white/20 transition-all text-xs whitespace-nowrap"
            title="Press Cmd+K to search"
          >
            <Search className="h-3.5 w-3.5 text-accent" />
            <span className="text-[11px] font-mono hidden xl:inline">Search</span>
            <kbd className="px-1.5 py-0.5 rounded bg-surface-light text-[9px] font-mono text-text-muted border border-white/10">
              ⌘K
            </kbd>
          </button>

          {/* Light / Dark Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center space-x-1.5 px-2.5 py-2 rounded-lg border border-white/10 bg-surface text-text-muted hover:text-accent hover:border-accent/40 transition-all text-xs font-mono font-bold whitespace-nowrap"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Light or Dark Mode"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span className="hidden 2xl:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-primary" />
                <span className="hidden 2xl:inline">Dark</span>
              </>
            )}
          </button>

          {/* Real-time Notification Bell */}
          {user && (
            <button
              onClick={() => setNotificationCenterOpen(true)}
              className="relative p-2 rounded-lg border border-white/10 bg-surface text-text-muted hover:text-text hover:border-white/20 transition-all"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent animate-pulse" />
            </button>
          )}

          {user ? (
            <div className="flex items-center space-x-2 sm:space-x-3">
              <Link
                href={dashboardHref}
                className={`flex items-center space-x-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                  pathname.startsWith(dashboardHref)
                    ? isAdmin
                      ? 'border-secondary bg-secondary/20 text-secondary'
                      : 'border-accent bg-accent/10 text-accent'
                    : 'border-white/10 bg-surface text-text-muted hover:text-text hover:bg-surface-light'
                }`}
              >
                {isAdmin ? (
                  <Shield className="h-3.5 w-3.5" />
                ) : (
                  <LayoutDashboard className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">{dashboardLabel}</span>
              </Link>

              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-bold text-text">{user.username}</span>
                {isAdmin ? (
                  <span className="text-[10px] font-mono font-bold text-secondary uppercase tracking-wider">ADMIN</span>
                ) : (
                  <span className="text-[10px] font-mono text-accent">PLAYER #{user.id.slice(-4)}</span>
                )}
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center space-x-1.5 rounded-lg border border-white/10 bg-surface px-3 py-1.5 text-xs font-semibold text-text-muted hover:bg-danger/20 hover:text-danger hover:border-danger/30 transition-all"
                title="Log Out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2 shrink-0">
              <Link
                href="/login"
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-text-muted hover:text-text transition-colors whitespace-nowrap"
              >
                Log In
              </Link>
              <Link
                href="/register"
                className="clip-esports-sm bg-gradient-to-r from-primary to-accent px-3.5 py-2 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-primary/25 hover:brightness-110 transition-all whitespace-nowrap"
              >
                Start Racing
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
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
                  isActive ? 'bg-primary/10 text-primary border border-primary/30' : 'text-text-muted hover:bg-surface-light'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.name}</span>
              </Link>
            );
          })}
          {user && (
            <Link
              href={dashboardHref}
              className={`flex items-center space-x-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-surface-light ${
                isAdmin ? 'text-secondary' : 'text-accent'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>{dashboardLabel}</span>
            </Link>
          )}
          <Link
            href="/developer"
            className={`flex items-center space-x-3 rounded-lg px-3 py-2.5 text-sm font-mono font-bold ${
              pathname === '/developer'
                ? 'bg-accent/15 text-accent border border-accent/30'
                : 'text-accent hover:bg-surface-light'
            }`}
          >
            <Cpu className="h-4 w-4" />
            <span>Engineer Profile &amp; Game Mode</span>
          </Link>
        </div>
      )}

      {/* Global Modals & Drawers */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
      <NotificationCenter
        isOpen={notificationCenterOpen}
        onClose={() => setNotificationCenterOpen(false)}
      />
      <GlobalInviteListener />
    </header>
  );
}
