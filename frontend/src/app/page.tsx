'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import ThreeArena from '../game/three/ThreeArena';
import { TRACK_THEMES, TrackTheme } from '../game/three/TrackCatalog';
import { RacerVisualState } from '../game/RacingCanvas';
import { api } from '../lib/api';
import {
  ChevronRight,
  Flame,
  Trophy,
  Gauge,
  KeyRound,
  Car,
  Languages,
  Sparkles,
  Play,
  RotateCcw,
  Users,
  ShieldCheck,
  Radio,
  Crosshair,
  ArrowUpRight,
  Compass,
  Zap,
  Bot,
  Terminal,
  Cpu,
} from 'lucide-react';

interface FleetShowcaseCar {
  id: string;
  code: string;
  name: string;
  category: string;
  paintHex: string;
  accentHex: string;
  topSpeed: string;
  specTag: string;
  exhaust: string;
}

const FLEET_LINEUP: FleetShowcaseCar[] = [
  {
    id: 'car_bmw_i7',
    code: '07',
    name: 'BMW i7 M70',
    category: 'Flagship Two-Tone EV Sedan',
    paintHex: '#B96B42',
    accentHex: '#1E293B',
    topSpeed: '342 KM/H',
    specTag: 'Liquid Copper / Sapphire Black',
    exhaust: 'Dual Aero Diffuser',
  },
  {
    id: 'car_cyber_phantom',
    code: '01',
    name: 'Land Cruiser Prado J250',
    category: 'Tactical Expedition 4x4 SUV',
    paintHex: '#F3F2EE',
    accentHex: '#2A303B',
    topSpeed: '330 KM/H',
    specTag: 'Pearl White / Matte Arch',
    exhaust: 'Single Heavy Trail',
  },
  {
    id: 'car_solaris_drift',
    code: '02',
    name: 'GMC Hummer EV',
    category: 'All-Terrain Electric Super-Truck',
    paintHex: '#6B786F',
    accentHex: '#CBD5E1',
    topSpeed: '336 KM/H',
    specTag: 'Moonshot Sage Satin',
    exhaust: 'CNC Star-Gear Torque',
  },
  {
    id: 'car_apex_valkyrie',
    code: '03',
    name: 'Venom Lime GT3 RS',
    category: 'Track-Focused Coupe',
    paintHex: '#A3E635',
    accentHex: '#0F172A',
    topSpeed: '345 KM/H',
    specTag: 'Acid Lime / GT Carbon Wing',
    exhaust: 'Quad Titanium Tips',
  },
  {
    id: 'car_titan_apex',
    code: '04',
    name: 'Land Rover Defender 90',
    category: 'Heritage Short-Wheelbase 4x4',
    paintHex: '#6B7765',
    accentHex: '#F8FAFC',
    topSpeed: '328 KM/H',
    specTag: 'Pangea Green / White Roof',
    exhaust: 'Twin Overland Pipe',
  },
  {
    id: 'car_crimson_fury',
    code: '05',
    name: 'Aurum Teardrop GT',
    category: 'Bubble-Canopy Megacar',
    paintHex: '#D4B475',
    accentHex: '#78350F',
    topSpeed: '348 KM/H',
    specTag: 'Champagne Metallic / Carbon Vent',
    exhaust: 'Center Oval Thruster',
  },
  {
    id: 'car_neon_viper',
    code: '06',
    name: 'Cerulean Apex X',
    category: 'Twin-Haunch Mid-Engine Supercar',
    paintHex: '#0EA5E9',
    accentHex: '#EF4444',
    topSpeed: '346 KM/H',
    specTag: 'Electric Blue / Center-Lock',
    exhaust: 'Dual High-Mount Nitro',
  },
];

const MINI_PROMPTS = [
  'precision throttle full velocity',
  'apex corner boost nitro drive',
  'shift gears strike clean keys',
];

export default function HomePage() {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [activeTrack, setActiveTrack] = useState<TrackTheme>('neon_city');
  const [selectedFleetId, setSelectedFleetId] = useState<string>('car_bmw_i7');

  // Interactive cockpit mini-ignition typing test (real live speed input on homepage)
  const [promptIndex, setPromptIndex] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [startTs, setStartTs] = useState<number | null>(null);
  const [liveWpm, setLiveWpm] = useState(0);
  const [ignitionBoost, setIgnitionBoost] = useState(0);

  const activePrompt = MINI_PROMPTS[promptIndex];

  // Hero 3D live circuit racers (using genuine KEYRUSH car IDs)
  const [heroRacers, setHeroRacers] = useState<RacerVisualState[]>([
    {
      userId: 'p1',
      username: 'YOU // BMW i7',
      carId: 'car_bmw_i7',
      progressPercent: 48,
      speed: 88,
      nitroActive: true,
      rankPosition: 1,
      finished: false,
      isCurrentPlayer: true,
    },
    {
      userId: 'p2',
      username: 'GT3_Apex',
      carId: 'car_apex_valkyrie',
      progressPercent: 41,
      speed: 79,
      nitroActive: false,
      rankPosition: 2,
      finished: false,
    },
    {
      userId: 'p3',
      username: 'DhakaDrift',
      carId: 'car_neon_viper',
      progressPercent: 34,
      speed: 74,
      nitroActive: false,
      rankPosition: 3,
      finished: false,
    },
    {
      userId: 'p4',
      username: 'Overland90',
      carId: 'car_titan_apex',
      progressPercent: 28,
      speed: 69,
      nitroActive: false,
      rankPosition: 4,
      finished: false,
    },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setHeroRacers((prev) => {
        const updated = prev.map((racer) => {
          const playerBoost = racer.isCurrentPlayer ? ignitionBoost * 0.45 : 0;
          const step = ((racer.speed + playerBoost) / 100) * 0.34;
          let nextProgress = racer.progressPercent + step;
          if (nextProgress >= 100) nextProgress = 0;
          return {
            ...racer,
            carId: racer.isCurrentPlayer ? selectedFleetId : racer.carId,
            progressPercent: nextProgress,
            speed: racer.isCurrentPlayer ? Math.max(75, Math.min(145, 84 + Math.round(ignitionBoost))) : racer.speed,
            nitroActive: racer.isCurrentPlayer ? ignitionBoost > 25 || (nextProgress > 52 && nextProgress < 88) : nextProgress > 62 && nextProgress < 84,
          };
        });
        const sorted = [...updated].sort((a, b) => b.progressPercent - a.progressPercent);
        return updated.map((r) => ({
          ...r,
          rankPosition: sorted.findIndex((s) => s.userId === r.userId) + 1,
        }));
      });
    }, 90);

    return () => clearInterval(interval);
  }, [ignitionBoost, selectedFleetId]);

  useEffect(() => {
    api.getGlobalLeaderboard(8).then((data) => setLeaderboard(data || [])).catch(() => {});
  }, []);

  // Decay ignition boost gently when user stops typing in mini cockpit
  useEffect(() => {
    if (ignitionBoost <= 0) return;
    const t = setInterval(() => {
      setIgnitionBoost((b) => (b > 2 ? b * 0.88 : 0));
    }, 180);
    return () => clearInterval(t);
  }, [ignitionBoost]);

  const handleMiniTyping = (val: string) => {
    const now = Date.now();
    if (!startTs && val.length > 0) {
      setStartTs(now);
    }

    // Strict character check just like international race rules
    if (activePrompt.startsWith(val)) {
      setTypedText(val);
      const elapsedMin = startTs ? Math.max((now - startTs) / 60000, 0.015) : 0.02;
      const computedWpm = val.length > 1 ? Math.min(210, Math.round(val.length / 5 / elapsedMin)) : 0;
      setLiveWpm(computedWpm);
      setIgnitionBoost((prev) => Math.min(90, prev + 16));

      if (val === activePrompt) {
        setTimeout(() => {
          setTypedText('');
          setStartTs(null);
          setPromptIndex((i) => (i + 1) % MINI_PROMPTS.length);
        }, 420);
      }
    }
  };

  const resetMiniPrompt = () => {
    setTypedText('');
    setStartTs(null);
    setLiveWpm(0);
    setIgnitionBoost(0);
  };

  const selectedCar = useMemo(
    () => FLEET_LINEUP.find((c) => c.id === selectedFleetId) || FLEET_LINEUP[0],
    [selectedFleetId],
  );

  const selectedTrackMeta = useMemo(
    () => TRACK_THEMES.find((t) => t.id === activeTrack) || TRACK_THEMES[TRACK_THEMES.length - 1],
    [activeTrack],
  );

  const sortedHeroStandings = useMemo(
    () => [...heroRacers].sort((a, b) => a.rankPosition - b.rankPosition),
    [heroRacers],
  );

  return (
    <div className="flex flex-col pb-24">
      {/* ================= 1. TOP TELEMETRY RACE TICKER ================= */}
      <div className="border-b border-white/10 bg-surface-dark/70 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-[11px] font-mono text-text-muted overflow-hidden">
          <div className="flex items-center space-x-5 whitespace-nowrap">
            <span className="inline-flex items-center space-x-1.5 text-emerald-400 font-bold">
              <Radio className="h-3 w-3 animate-pulse" />
              <span>CIRCUITS LIVE</span>
            </span>
            <span className="hidden sm:inline text-text-dim">|</span>
            <span className="hidden sm:inline">
              CONTEST ROOMS: <strong className="text-text">3–7 RACERS</strong>
            </span>
            <span className="hidden md:inline text-text-dim">|</span>
            <span className="hidden md:inline">
              FLEET: <strong className="text-accent">7 UNLOCKED 3D VEHICLES</strong>
            </span>
            <span className="hidden lg:inline text-text-dim">|</span>
            <span className="hidden lg:inline">
              INPUT: <strong className="text-text">EN + BN UNICODE / IME</strong>
            </span>
          </div>

          <div className="flex items-center space-x-3">
            {leaderboard[0] ? (
              <Link href="/leaderboard" className="hover:text-accent transition-colors truncate">
                WORLD #1: <strong className="text-warning">{leaderboard[0].username}</strong>{' '}
                <span className="text-accent">({leaderboard[0].bestWpm} WPM)</span>
              </Link>
            ) : (
              <Link href="/leaderboard" className="hover:text-accent transition-colors">
                GLOBAL TIMING TOWER &rarr;
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ================= 2. HERO STAGE: COCKPIT + LIVE 3D CIRCUIT ================= */}
      <section className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* LEFT COCKPIT COMMAND (5 Cols) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-5 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              {/* Highlighted Animated Engineer / Architect Dock on Hero Left */}
              <motion.div
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45 }}
                className="relative group"
              >
                {/* Animated luminous aura behind the Engineering dock */}
                <motion.div
                  aria-hidden="true"
                  animate={{ opacity: [0.45, 0.9, 0.45], scale: [1, 1.015, 1] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-primary via-accent to-secondary blur-md opacity-70 pointer-events-none"
                />

                <Link
                  href="/developer"
                  className="relative flex items-center justify-between gap-3 rounded-xl border border-accent/60 bg-surface/95 px-3.5 py-2.5 backdrop-blur-xl shadow-lg hover:border-accent transition-all overflow-hidden"
                >
                  {/* Sweeping animated highlight shine */}
                  <motion.span
                    aria-hidden="true"
                    animate={{ x: ['-120%', '220%'] }}
                    transition={{ duration: 3.2, repeat: Infinity, repeatDelay: 1.5, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-y-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-accent/25 to-transparent"
                  />

                  <div className="relative flex items-center space-x-3 min-w-0">
                    <div className="relative shrink-0">
                      <img
                        src="/assets/developer/farhad-1.jpg"
                        alt="Md. Farhadul Islam"
                        className="h-10 w-10 rounded-lg object-cover object-top border border-accent/60 shadow"
                      />
                      <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded bg-accent text-black shadow">
                        <Terminal className="h-2.5 w-2.5" />
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center space-x-1.5 text-[10px] font-mono font-bold text-accent uppercase tracking-widest">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                        <span>SYSTEM ARCHITECT // FULL-STACK + 3D ENGINE</span>
                      </div>
                      <div className="font-display text-xs sm:text-sm font-black text-text truncate group-hover:text-accent transition-colors">
                        Md. Farhadul Islam &bull; Full-Stack Engineer
                      </div>
                    </div>
                  </div>

                  <div className="relative shrink-0 clip-esports-sm flex items-center space-x-1 bg-accent/15 border border-accent/40 px-2.5 py-1.5 text-[10px] font-mono font-black text-accent group-hover:bg-accent group-hover:text-black transition-all">
                    <Cpu className="h-3.5 w-3.5" />
                    <span>OPEN</span>
                    <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </Link>
              </motion.div>

              <div className="inline-flex items-center space-x-2 clip-esports-sm bg-accent/10 border border-accent/30 px-3 py-1 text-[11px] font-mono font-bold text-accent uppercase tracking-widest">
                <Crosshair className="h-3.5 w-3.5" />
                <span>Season 01 // Server-Authoritative 3D Racing</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl xl:text-[3.6rem] font-black tracking-tight text-text leading-[0.98] uppercase">
                Type Fast.
                <br />
                <span className="bg-gradient-to-r from-primary via-accent to-sky-300 bg-clip-text text-transparent">
                  Outrun The Grid.
                </span>
              </h1>

              <p className="text-sm text-text-muted leading-relaxed max-w-xl">
                Every accurate keystroke pushes real wheel spin, turbo exhaust smoke, and live overtakes across six dynamic 3D circuits. Challenge AI rivals solo or lock into private 3–7 player contest rooms.
              </p>

              {/* Primary Action Controls */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/practice"
                  className="clip-esports group inline-flex items-center space-x-2.5 bg-gradient-to-r from-primary to-accent px-6 py-3.5 text-xs sm:text-sm font-black uppercase tracking-wider text-white shadow-lg shadow-primary/25 hover:brightness-110 transition-all"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Enter Practice Arena</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/multiplayer"
                  className="clip-esports inline-flex items-center space-x-2 border border-white/15 bg-surface px-5 py-3.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-text hover:border-accent/50 hover:bg-surface-light transition-all"
                >
                  <Flame className="h-4 w-4 text-accent" />
                  <span>3–7P Contest Room</span>
                </Link>
              </div>
            </div>

            {/* Interactive Micro-Ignition Typing Test right inside Hero */}
            <div className="hud-panel hud-scanlines rounded-xl p-4 space-y-3 border-l-2 border-l-accent">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-bold text-accent uppercase tracking-wider flex items-center space-x-1.5">
                  <Gauge className="h-3.5 w-3.5" />
                  <span>Live Ignition Test (Drives P1 Car)</span>
                </span>
                <div className="flex items-center space-x-3">
                  <span className="text-text font-bold">
                    {liveWpm > 0 ? `${liveWpm} WPM` : 'READY'}
                  </span>
                  <button
                    type="button"
                    onClick={resetMiniPrompt}
                    className="text-text-muted hover:text-accent transition-colors"
                    title="Reset ignition test"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Prompt visualization */}
              <div className="font-mono text-xs sm:text-sm tracking-wide bg-surface-dark/80 rounded-lg px-3 py-2 border border-white/5 select-none">
                <span className="text-emerald-400 font-bold">{typedText}</span>
                <span className="typing-caret mx-0.5" />
                <span className="text-text-muted">{activePrompt.slice(typedText.length)}</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={typedText}
                  onChange={(e) => handleMiniTyping(e.target.value)}
                  placeholder="Click here & type the line above to boost your 3D car..."
                  aria-label="Live hero typing ignition test"
                  className="flex-1 rounded-lg border border-white/10 bg-surface px-3 py-2 text-xs font-mono text-text placeholder:text-text-dim focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              {/* Dynamic RPM / Nitro Bar */}
              <div className="h-1.5 w-full rounded-full bg-surface-dark overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary via-accent to-emerald-400 transition-all duration-150"
                  style={{ width: `${Math.min(100, 12 + ignitionBoost)}%` }}
                />
              </div>
            </div>
          </motion.div>

          {/* RIGHT LIVE 3D CIRCUIT STAGE (7 Cols) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-7 flex flex-col justify-center"
          >
            <div className="hud-panel rounded-2xl p-2.5 sm:p-3 flex flex-col space-y-2.5 shadow-2xl border border-white/10 relative overflow-hidden">
              {/* Top Broadcast Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-0.5 text-[11px] font-mono">
                <div className="flex items-center space-x-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-bold text-text uppercase tracking-wider">
                    FEED // {selectedTrackMeta.name}
                  </span>
                  <span className="hidden sm:inline px-2 py-0.5 rounded bg-surface-light text-text-muted text-[10px]">
                    {selectedCar.name}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <Link
                    href="/garage"
                    className="inline-flex items-center space-x-1 text-accent hover:underline font-bold"
                  >
                    <span>Swap Car in Garage</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              {/* 3D Viewport */}
              <div className="relative rounded-xl overflow-hidden border border-white/10 bg-surface-dark">
                <ThreeArena
                  racers={heroRacers}
                  raceStarted={true}
                  trackTheme={activeTrack}
                  minimalMode={true}
                />

                {/* Bottom-left Track Switcher Overlay */}
                <div className="absolute bottom-3 left-3 z-20 flex flex-wrap gap-1.5 max-w-[75%]">
                  {TRACK_THEMES.map((track) => {
                    const isActive = activeTrack === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => setActiveTrack(track.id)}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wide backdrop-blur-md transition-all border ${
                          isActive
                            ? 'bg-accent text-black border-accent shadow-md shadow-accent/30'
                            : 'bg-black/65 text-slate-200 border-white/15 hover:border-accent/60'
                        }`}
                      >
                        {track.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>

                {/* Top-right Live Timing Tower Mini-Overlay */}
                <div className="hidden sm:block absolute top-3 right-3 z-20 w-48 rounded-lg bg-black/70 border border-white/15 backdrop-blur-md p-2.5 text-[10px] font-mono text-white space-y-1.5">
                  <div className="flex items-center justify-between text-[9px] text-slate-400 uppercase tracking-wider border-b border-white/10 pb-1">
                    <span>LIVE GRID</span>
                    <span className="text-emerald-400">TELEMETRY</span>
                  </div>
                  {sortedHeroStandings.map((r, idx) => (
                    <div key={r.userId} className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5 truncate">
                        <span
                          className={`w-4 text-center font-bold ${
                            idx === 0 ? 'text-amber-400' : 'text-slate-400'
                          }`}
                        >
                          P{idx + 1}
                        </span>
                        <span className={r.isCurrentPlayer ? 'text-cyan-300 font-bold truncate' : 'text-slate-200 truncate'}>
                          {r.username}
                        </span>
                      </div>
                      <span className="text-slate-400 tabular-nums">{Math.round(r.speed)} WPM</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Compact Bottom Circuit Telemetry Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-0.5 text-[11px] font-mono text-text-muted">
                <span className="truncate">{selectedTrackMeta.desc}</span>
                <span className="text-[10px] text-accent font-bold shrink-0">
                  {selectedTrackMeta.badge} • 60 FPS WEBGL
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================= 3. 7-CAR PIT LANE FLEET ROSTER (INTERACTIVE) ================= */}
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-20 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-accent">
              GARAGE FLEET // ALL 7 VEHICLES UNLOCKED
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-text mt-1 uppercase tracking-tight">
              Choose Your Chassis. Zero Pay-to-Win.
            </h2>
          </div>
          <Link
            href="/garage"
            className="clip-esports-sm inline-flex items-center space-x-2 border border-accent/40 bg-accent/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-accent hover:bg-accent hover:text-black transition-all self-start sm:self-auto"
          >
            <Car className="h-4 w-4" />
            <span>Open Full 3D Showroom</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive Car List Selector */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FLEET_LINEUP.map((car) => {
              const active = selectedFleetId === car.id;
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => setSelectedFleetId(car.id)}
                  className={`text-left p-4 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                    active
                      ? 'hud-panel border-accent shadow-lg shadow-accent/15'
                      : 'border-white/10 bg-surface/60 hover:bg-surface hover:border-white/25'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-surface-light text-text-muted">
                        #{car.code}
                      </span>
                      <span className="text-xs font-bold text-text truncate">{car.name}</span>
                    </div>
                    <p className="text-[11px] text-text-muted truncate">{car.category}</p>
                    <p className="text-[10px] font-mono text-accent">{car.specTag}</p>
                  </div>

                  {/* Color swatch dual ring */}
                  <div className="shrink-0 flex flex-col items-end space-y-1.5">
                    <div
                      className="w-7 h-7 rounded-lg border border-white/20 shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${car.paintHex} 60%, ${car.accentHex} 60%)`,
                      }}
                    />
                    <span className="text-[9px] font-mono text-text-dim">{car.topSpeed}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Vehicle Telemetry Detail Card */}
          <div className="lg:col-span-5 hud-panel hud-scanlines rounded-2xl p-6 flex flex-col justify-between space-y-6 border border-white/10">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-widest text-accent font-bold">
                  CHASSIS #{selectedCar.code} SPEC
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold">
                  UNLOCKED FOR ALL
                </span>
              </div>

              <div className="flex items-center space-x-4">
                <div
                  className="w-16 h-16 rounded-2xl border border-white/20 shadow-lg shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${selectedCar.paintHex} 55%, ${selectedCar.accentHex} 55%)`,
                  }}
                />
                <div>
                  <h3 className="font-display text-2xl font-black text-text">{selectedCar.name}</h3>
                  <p className="text-xs text-text-muted">{selectedCar.category}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 font-mono text-xs">
                <div className="p-3 rounded-lg bg-surface-dark/70 border border-white/5">
                  <span className="text-[10px] text-text-dim block">FACTORY FINISH</span>
                  <span className="font-bold text-text mt-0.5 block">{selectedCar.specTag}</span>
                </div>
                <div className="p-3 rounded-lg bg-surface-dark/70 border border-white/5">
                  <span className="text-[10px] text-text-dim block">EXHAUST SMOKE</span>
                  <span className="font-bold text-accent mt-0.5 block">{selectedCar.exhaust}</span>
                </div>
                <div className="p-3 rounded-lg bg-surface-dark/70 border border-white/5">
                  <span className="text-[10px] text-text-dim block">CUSTOMIZATION</span>
                  <span className="font-bold text-text mt-0.5 block">5 PBR Finishes &amp; Rims</span>
                </div>
                <div className="p-3 rounded-lg bg-surface-dark/70 border border-white/5">
                  <span className="text-[10px] text-text-dim block">FAIR PLAY BALANCE</span>
                  <span className="font-bold text-emerald-400 mt-0.5 block">100% Equal Speed</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Link
                href="/garage"
                className="clip-esports flex-1 text-center bg-primary hover:bg-primary-hover text-white font-bold text-xs uppercase tracking-wider py-3 transition-all"
              >
                Inspect in 3D Garage
              </Link>
              <Link
                href="/practice"
                className="clip-esports flex-1 text-center border border-white/15 bg-surface-light hover:border-accent/50 text-text font-bold text-xs uppercase tracking-wider py-3 transition-all"
              >
                Drive This Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 4. GAMEPLAY MODES BENTO (PLAYER CENTRIC) ================= */}
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-20 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-primary">
              COMPETITIVE MODES
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-text mt-1 uppercase tracking-tight">
              Built For Pure Typing Velocity
            </h2>
          </div>
          <span className="text-xs font-mono text-text-muted">
            English &amp; Bangla Unicode • Strict Word-Lock Input Engine
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Mode 1: Private Multiplayer Contest Rooms (7 Cols) */}
          <div className="lg:col-span-7 hud-panel rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6 border border-primary/25 relative overflow-hidden">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center space-x-2 text-xs font-mono font-bold uppercase text-primary">
                  <Users className="h-4 w-4" />
                  <span>Private Multiplayer Contest Rooms</span>
                </span>
                <span className="px-2.5 py-0.5 rounded bg-primary/15 text-primary text-[10px] font-mono font-bold">
                  3 – 7 PLAYERS
                </span>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-black text-text">
                Host Closed Contests With Friends.
              </h3>

              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                Running contests are kept hidden from public browsing for security. Spin up a room with custom English, Bangla, or pasted passages, invite online players by username or Room Code, and race distraction-free to the podium.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 font-mono text-xs">
                <div className="rounded-lg bg-surface-dark/70 border border-white/5 p-3">
                  <KeyRound className="h-4 w-4 text-accent mb-1.5" />
                  <div className="font-bold text-text">Room Code Gate</div>
                  <div className="text-[10px] text-text-muted mt-0.5">Direct join via code</div>
                </div>
                <div className="rounded-lg bg-surface-dark/70 border border-white/5 p-3">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 mb-1.5" />
                  <div className="font-bold text-text">1 Room Per ID</div>
                  <div className="text-[10px] text-text-muted mt-0.5">Max 2 hosts / 15h</div>
                </div>
                <div className="rounded-lg bg-surface-dark/70 border border-white/5 p-3">
                  <Trophy className="h-4 w-4 text-warning mb-1.5" />
                  <div className="font-bold text-text">Live Finish Podium</div>
                  <div className="text-[10px] text-text-muted mt-0.5">Instant scores &amp; rematch</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/multiplayer"
                className="clip-esports inline-flex items-center space-x-2 bg-primary hover:bg-primary-hover px-5 py-3 text-xs font-black uppercase tracking-wider text-white transition-all"
              >
                <span>Open Contest Lobby</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="clip-esports inline-flex items-center space-x-2 border border-white/15 bg-surface px-5 py-3 text-xs font-bold uppercase tracking-wider text-text hover:border-accent/50 transition-all"
              >
                <span>Create Player Account</span>
              </Link>
            </div>
          </div>

          {/* Right Stack: Solo AI Practice & Dual-Language Engine (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="hud-panel rounded-2xl p-6 flex-1 flex flex-col justify-between space-y-4 border border-accent/25">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono font-bold uppercase text-accent">
                  <span className="inline-flex items-center space-x-1.5">
                    <Bot className="h-4 w-4" />
                    <span>Solo Drills &amp; Bot Rivals</span>
                  </span>
                  <span className="text-[10px] text-text-muted">UP TO 10 CARS</span>
                </div>
                <h3 className="font-display text-xl font-bold text-text">
                  Easy, Medium, Hard &amp; Custom Text
                </h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Paste your own paragraph or pick curated drills. Road lanes scale automatically with grid size, while Easy/Medium/Hard bot rivals match real pace curves.
                </p>
              </div>
              <Link
                href="/practice"
                className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-accent hover:underline"
              >
                <span>Launch Solo Setup</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="hud-panel rounded-2xl p-6 flex-1 flex flex-col justify-between space-y-4 border border-secondary/25">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono font-bold uppercase text-secondary">
                  <span className="inline-flex items-center space-x-1.5">
                    <Languages className="h-4 w-4" />
                    <span>Bangla + English + Season Pass</span>
                  </span>
                  <span className="text-[10px] text-text-muted">IME READY</span>
                </div>
                <h3 className="font-display text-xl font-bold text-text">
                  50-Tier Battle Pass &amp; AI Key Diagnostics
                </h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Every finished drill feeds your character-miss heatmap, ELO rank progression, and 50-tier Battle Pass cosmetics—strictly verified server-side.
                </p>
              </div>
              <Link
                href="/battlepass"
                className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-secondary hover:underline"
              >
                <span>Inspect Season 1 Pass</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 5. 6 PRO 3D CIRCUITS GALLERY ================= */}
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-20 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-accent">
              THREE.JS ENVIRONMENTS
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-text mt-1 uppercase tracking-tight">
              Six Dynamic 3D Racing Biomes
            </h2>
          </div>
          <span className="text-xs font-mono text-text-muted flex items-center space-x-1.5">
            <Compass className="h-3.5 w-3.5 text-accent" />
            <span>Selectable in both Solo &amp; Multiplayer setup</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TRACK_THEMES.map((track) => (
            <Link
              key={track.id}
              href="/practice"
              onClick={() => setActiveTrack(track.id)}
              className="group relative rounded-xl overflow-hidden border border-white/10 bg-surface hover:border-accent/60 transition-all"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-surface-dark relative">
                <img
                  src={track.previewImage}
                  alt={track.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                <div className="absolute top-2.5 left-2.5 flex items-center space-x-1.5 px-2 py-0.5 rounded bg-black/70 border border-white/15 text-[10px] font-mono text-white">
                  <span className={`w-1.5 h-1.5 rounded-full ${track.dot}`} />
                  <span>{track.badge}</span>
                </div>
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="font-display text-base font-bold text-white group-hover:text-accent transition-colors">
                    {track.name}
                  </div>
                  <p className="text-[11px] text-slate-300 line-clamp-1 mt-0.5">{track.desc}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ================= 6. WORLD TIMING TOWER (REAL BACKEND LEADERBOARD) ================= */}
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-20 space-y-6">
        <div className="hud-panel rounded-2xl overflow-hidden border border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-surface-dark/50">
            <div className="flex items-center space-x-2.5">
              <Trophy className="h-5 w-5 text-warning" />
              <div>
                <h2 className="font-display text-lg font-black text-text uppercase tracking-wide">
                  Global Timing Tower
                </h2>
                <p className="text-[11px] font-mono text-text-muted">
                  Server-verified peak Net WPM standings
                </p>
              </div>
            </div>
            <Link
              href="/leaderboard"
              className="inline-flex items-center space-x-1 text-xs font-mono font-bold text-accent hover:underline"
            >
              <span>VIEW FULL STANDINGS</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            {leaderboard.length > 0 ? (
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-surface-dark/40 text-[10px] uppercase tracking-wider text-text-dim border-b border-white/5">
                  <tr>
                    <th className="px-6 py-3">Pos</th>
                    <th className="px-6 py-3">Racer</th>
                    <th className="px-6 py-3">Region</th>
                    <th className="px-6 py-3">Level</th>
                    <th className="px-6 py-3 text-right">Best Velocity</th>
                    <th className="px-6 py-3 text-right">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {leaderboard.map((player) => (
                    <tr key={`${player.rank}-${player.username}`} className="hover:bg-surface-light/40 transition-colors">
                      <td className="px-6 py-3.5 font-black">
                        <span
                          className={`inline-flex w-7 h-6 items-center justify-center rounded text-[11px] ${
                            player.rank === 1
                              ? 'bg-amber-400 text-black'
                              : player.rank === 2
                              ? 'bg-slate-300 text-black'
                              : player.rank === 3
                              ? 'bg-amber-700 text-white'
                              : 'bg-surface-light text-text-muted'
                          }`}
                        >
                          P{player.rank}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-bold text-text">
                        <Link href={`/players/${player.username}`} className="hover:text-accent transition-colors">
                          {player.username}
                        </Link>
                      </td>
                      <td className="px-6 py-3.5 text-text-muted">{player.country || 'GLOBAL'}</td>
                      <td className="px-6 py-3.5 text-text-muted">LVL {player.level || 1}</td>
                      <td className="px-6 py-3.5 text-right font-bold text-accent">{player.bestWpm} WPM</td>
                      <td className="px-6 py-3.5 text-right text-emerald-400">{player.accuracy}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="py-12 px-6 text-center space-y-2">
                <p className="text-sm font-semibold text-text">Timing Tower Awaits First Official Lap</p>
                <p className="text-xs text-text-muted">
                  Complete a solo drill or 3–7 player multiplayer race to publish your verified speed record.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= 7. STARTING GRID FINAL LAUNCH STRIP ================= */}
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-16">
        <div className="hud-panel rounded-2xl p-6 sm:p-10 border border-accent/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-1.5 text-[11px] font-mono font-bold text-accent uppercase tracking-widest">
              <Zap className="h-3.5 w-3.5" />
              <span>LIGHTS OUT &amp; AWAY WE TYPE</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-text">
              Ready on the Starting Grid?
            </h2>
            <p className="text-xs sm:text-sm text-text-muted">
              Jump directly into solo practice as a guest or create a free Player account to customize all 7 vehicles and host private 3–7 player contest rooms.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/practice"
              className="clip-esports bg-gradient-to-r from-primary to-accent px-6 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-primary/25 hover:brightness-110 transition-all"
            >
              Start Practice
            </Link>
            <Link
              href="/register"
              className="clip-esports border border-white/15 bg-surface px-6 py-3 text-xs font-bold uppercase tracking-wider text-text hover:border-accent/50 transition-all"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
