'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import ThreeArena from '../game/three/ThreeArena';
import { RacerVisualState } from '../game/RacingCanvas';
import { api } from '../lib/api';
import {
  Zap,
  Trophy,
  Users,
  ShieldCheck,
  ChevronRight,
  Flame,
  Award,
  Globe,
  Sparkles,
  Shield,
  Layers,
  Activity,
  CheckCircle2,
  Lock,
  ArrowRight,
  Eye,
} from 'lucide-react';

export default function HomePage() {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);

  // Hero interactive 3D demonstration racers
  const [heroRacers, setHeroRacers] = useState<RacerVisualState[]>([
    {
      userId: 'p1',
      username: 'ApexPredator',
      carId: 'car_cyber_phantom',
      progressPercent: 68,
      speed: 88,
      nitroActive: true,
      rankPosition: 1,
      finished: false,
      isCurrentPlayer: true,
    },
    {
      userId: 'p2',
      username: 'VelocityQueen',
      carId: 'car_neon_viper',
      progressPercent: 59,
      speed: 76,
      nitroActive: false,
      rankPosition: 2,
      finished: false,
    },
    {
      userId: 'p3',
      username: 'DhakaDrifter',
      carId: 'car_crimson_fury',
      progressPercent: 49,
      speed: 68,
      nitroActive: false,
      rankPosition: 3,
      finished: false,
    },
    {
      userId: 'p4',
      username: 'AlgoByte',
      carId: 'car_titan_apex',
      progressPercent: 42,
      speed: 62,
      nitroActive: false,
      rankPosition: 4,
      finished: false,
    },
  ]);

  useEffect(() => {
    // Dynamic cinematic simulation for Hero showcase
    const interval = setInterval(() => {
      setHeroRacers((prev) =>
        prev.map((racer) => {
          let nextProgress = racer.progressPercent + (racer.speed / 100) * 0.35;
          if (nextProgress >= 100) nextProgress = 0;
          return {
            ...racer,
            progressPercent: nextProgress,
            nitroActive: nextProgress > 55 && nextProgress < 85,
          };
        }),
      );
    }, 100);

    // Fetch live leaderboard telemetry
    api.getGlobalLeaderboard(5).then((data) => setLeaderboard(data || [])).catch(() => {});

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col space-y-28 py-10">
      {/* 1. HERO SECTION */}
      <section className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center space-x-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-1.5 text-xs font-semibold text-accent backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="font-mono uppercase tracking-wider text-[11px]">KEYRUSH ARENA • High-Velocity 3D Typing Racing</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-text leading-tight">
            Your Keystrokes.{' '}
            <span className="bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent">
              Unstoppable Velocity.
            </span>
          </h1>

          <p className="text-sm sm:text-base leading-relaxed text-text-muted font-normal max-w-2xl mx-auto">
            The competitive 3D typing esports arena. Race hypercars synchronized with your exact words per minute, host 3–7 player multiplayer contest rooms, and master Bangla and English typing.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/practice"
              className="group flex items-center space-x-2 rounded-xl bg-gradient-to-r from-primary to-accent px-7 py-3 text-xs sm:text-sm font-bold text-white shadow-xl shadow-primary/20 hover:opacity-95 transition-all"
            >
              <span>Enter Practice Arena</span>
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>

            <Link
              href="/multiplayer"
              className="flex items-center space-x-2 rounded-xl border border-white/10 bg-surface px-6 py-3 text-xs sm:text-sm font-semibold text-text hover:bg-surface-light transition-all backdrop-blur-md"
            >
              <Flame className="h-4 w-4 text-accent" />
              <span>Multiplayer Contests (3–7)</span>
            </Link>
          </div>
        </div>

        {/* 3D Interactive Hero Arena Preview */}
        <div className="mt-12 w-full glass-panel action-stripe-top p-2.5 sm:p-4 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden bg-surface">
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/5 mb-3 text-xs font-mono text-text-muted">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-text font-bold uppercase tracking-wider text-[11px]">Live 3D Arena Telemetry</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-accent font-bold">100% Server Authoritative</span>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border border-white/5">
            <ThreeArena racers={heroRacers} raceStarted={true} trackTheme="neon_city" />
          </div>
        </div>
      </section>

      {/* 2. PLATFORM TELEMETRY TICKER */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass-panel p-5 rounded-2xl border border-white/10 space-y-1 bg-surface">
            <span className="text-xs text-text-muted font-mono uppercase tracking-wider block">Multiplayer Limits</span>
            <div className="text-2xl sm:text-3xl font-black font-mono text-accent">3 to 7</div>
            <span className="text-[11px] text-text-muted font-mono">Racers Per Room</span>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-white/10 space-y-1 bg-surface">
            <span className="text-xs text-text-muted font-mono uppercase tracking-wider block">Canonical Roles</span>
            <div className="text-2xl sm:text-3xl font-black font-mono text-amber-400">2 Roles</div>
            <span className="text-[11px] text-text-muted font-mono">PLAYER & ADMIN Only</span>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-white/10 space-y-1 bg-surface">
            <span className="text-xs text-text-muted font-mono uppercase tracking-wider block">Anti-Cheat Defense</span>
            <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-400">&gt; 220 WPM</div>
            <span className="text-[11px] text-text-muted font-mono">Velocity Gated</span>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-white/10 space-y-1 bg-surface">
            <span className="text-xs text-text-muted font-mono uppercase tracking-wider block">Typing Engines</span>
            <div className="text-2xl sm:text-3xl font-black font-mono text-purple-400">EN & BN</div>
            <span className="text-[11px] text-text-muted font-mono">Unicode & IME Ready</span>
          </div>
        </div>
      </section>

      {/* 3. DUAL-ROLE ECOSYSTEM PILLARS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-black text-text">The Dual-Role Ecosystem</h2>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            Clean two-role separation built exclusively for competitive typists (PLAYER) and global platform administrators (ADMIN).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pillar 1: PLAYER */}
          <div className="glass-panel action-card action-stripe-top p-6 sm:p-8 rounded-2xl border border-primary/30 flex flex-col justify-between space-y-6 relative overflow-hidden bg-surface group hover:border-primary/60 transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
                <Flame className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-accent uppercase tracking-widest">ROLE 01</span>
                <h3 className="font-display text-xl font-bold text-text mt-0.5">The Competitor (PLAYER)</h3>
              </div>
              <p className="text-xs text-text-muted leading-relaxed">
                Create and join 3–7 player multiplayer contest rooms, invite online friends by username or room code, race in distraction-free 3D arenas, customize hypercars, and climb the global ladder.
              </p>
              <ul className="space-y-1.5 text-xs font-mono text-text-muted pt-2 border-t border-white/5">
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                  <span>Multi-Room Contest Rooms (3–7 Players)</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                  <span>3D Garage Showroom & Battle Pass</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                  <span>AI Typing Coach & Distraction-Free Arenas</span>
                </li>
              </ul>
            </div>
            <Link
              href="/register"
              className="w-full py-2.5 rounded-xl bg-primary/20 text-primary border border-primary/30 font-bold text-xs text-center hover:bg-primary hover:text-white transition-all"
            >
              Join as Player
            </Link>
          </div>

          {/* Pillar 2: ADMIN */}
          <div className="glass-panel action-card action-stripe-top p-6 sm:p-8 rounded-2xl border border-secondary/30 flex flex-col justify-between space-y-6 relative overflow-hidden bg-surface group hover:border-secondary/60 transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-secondary/10 border border-secondary/20 text-secondary flex items-center justify-center">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-secondary uppercase tracking-widest">ROLE 02</span>
                <h3 className="font-display text-xl font-bold text-text mt-0.5">Platform Authority (ADMIN)</h3>
              </div>
              <p className="text-xs text-text-muted leading-relaxed">
                Platform administrators monitor real-time infrastructure telemetry, manage user accounts and roles, review anti-cheat velocity flags, and inspect audit logs.
              </p>
              <ul className="space-y-1.5 text-xs font-mono text-text-muted pt-2 border-t border-white/5">
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-secondary" />
                  <span>Live Database & Redis Telemetry</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-secondary" />
                  <span>User, Role & Anti-Cheat Oversight</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-secondary" />
                  <span>Immutable System Audit Trail</span>
                </li>
              </ul>
            </div>
            <Link
              href="/login"
              className="w-full py-2.5 rounded-xl bg-secondary/20 text-secondary border border-secondary/30 font-bold text-xs text-center hover:bg-secondary hover:text-white transition-all"
            >
              Admin Console
            </Link>
          </div>
        </div>
      </section>

      {/* 4. PRIVATE MULTIPLAYER CONTEST ROOMS CALLOUT */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4 gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-text">Private Multiplayer Contests (3–7 Players)</h2>
            <p className="text-xs text-text-muted">
              Running rooms stay hidden for security. Create your own contest room (up to 2 every 15h), invite friends by username, or join directly using a Room Code.
            </p>
          </div>
          <Link
            href="/multiplayer"
            className="text-xs font-semibold text-primary hover:text-accent flex items-center space-x-1"
          >
            <span>Open Multiplayer Lobby</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel action-card action-stripe-top rounded-2xl p-6 bg-surface space-y-3 border border-primary/25">
            <div className="flex items-center space-x-2 text-primary font-mono text-xs font-bold uppercase">
              <Zap className="h-4 w-4" />
              <span>Create & Host Contest</span>
            </div>
            <h3 className="font-display text-lg font-bold text-text">Host 3–7 Player Contests</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Configure track environment, language (EN/BN), and custom text. Up to 2 rooms every 15 hours per account with creator-only permanent delete control.
            </p>
            <Link
              href="/multiplayer"
              className="inline-flex items-center space-x-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover transition"
            >
              <span>Create Contest Room</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="glass-panel action-card action-stripe-top rounded-2xl p-6 bg-surface space-y-3 border border-accent/25">
            <div className="flex items-center space-x-2 text-accent font-mono text-xs font-bold uppercase">
              <Lock className="h-4 w-4" />
              <span>Direct Room Code Access</span>
            </div>
            <h3 className="font-display text-lg font-bold text-text">Join Securely via Room Code</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Active contests are strictly private—paste an invited Room Code on the Multiplayer page to enter a lobby (1 active room per player ID).
            </p>
            <Link
              href="/multiplayer"
              className="inline-flex items-center space-x-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-black text-black hover:opacity-90 transition"
            >
              <span>Join by Room Code</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. GLOBAL LEADERBOARD & UNIVERSITY CLUBS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Leaderboard Table */}
          <div className="glass-panel rounded-2xl p-6 bg-surface space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center space-x-2">
                <Award className="h-5 w-5 text-warning" />
                <h3 className="font-display text-lg font-bold text-text">Global Velocity Hall of Fame</h3>
              </div>
              <Link href="/leaderboard" className="text-xs font-semibold text-primary hover:underline">
                Full Standings
              </Link>
            </div>

            <div className="divide-y divide-white/5">
              {leaderboard.length > 0 ? (
                leaderboard.map((player) => (
                  <div key={player.rank} className="flex items-center justify-between py-3 text-xs">
                    <div className="flex items-center space-x-3">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-lg font-bold font-mono text-xs ${
                          player.rank === 1
                            ? 'bg-amber-400 text-black shadow-md shadow-amber-400/20'
                            : player.rank === 2
                            ? 'bg-slate-300 text-black'
                            : player.rank === 3
                            ? 'bg-amber-600 text-white'
                            : 'bg-surface-light text-text-muted'
                        }`}
                      >
                        #{player.rank}
                      </span>
                      <div>
                        <div className="font-bold text-text">{player.username}</div>
                        <div className="text-[10px] text-text-muted font-mono">
                          Level {player.level || 1} • {player.country || 'BD'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="font-bold text-accent">{player.bestWpm} WPM</div>
                      <div className="text-[10px] text-text-muted">{player.accuracy}% Acc</div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-6 text-center text-xs text-text-muted">
                  No verified race results yet. Complete your first practice or multiplayer race!
                </div>
              )}
            </div>
          </div>

          {/* 3D Garage & Practice Configurator Highlight */}
          <div className="glass-panel rounded-2xl p-6 bg-surface flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center space-x-2 border-b border-white/10 pb-4">
                <Zap className="h-5 w-5 text-accent" />
                <h3 className="font-display text-lg font-bold text-text">Distraction-Free Arena & 3D Garage</h3>
              </div>
              <p className="mt-4 text-xs text-text-muted leading-relaxed">
                Configure your language, difficulty, passage length, opponent count, and customized 3D hypercar before launch — then focus purely on speed inside the distraction-free racing arena.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="rounded-xl border border-white/5 bg-surface-light p-3">
                  <div className="font-semibold text-text">7 Hypercar Classes</div>
                  <div className="mt-1 text-[10px] text-text-muted">Zero Pay-to-Win Physics</div>
                </div>
                <div className="rounded-xl border border-white/5 bg-surface-light p-3">
                  <div className="font-semibold text-text">AI Typing Coach</div>
                  <div className="mt-1 text-[10px] text-text-muted">Weakness & Burst Analysis</div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/5 flex gap-3">
              <Link
                href="/garage"
                className="flex-1 text-center rounded-xl border border-accent/30 bg-accent/10 py-2.5 text-xs font-bold text-accent hover:bg-accent hover:text-black transition-all"
              >
                Open 3D Garage
              </Link>
              <Link
                href="/practice"
                className="flex-1 text-center rounded-xl border border-primary/30 bg-primary/10 py-2.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-all"
              >
                Start Solo Practice
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
