'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import ThreeArena from '../../game/three/ThreeArena';
import { TRACK_THEMES, TrackTheme } from '../../game/three/TrackCatalog';
import { RacerVisualState } from '../../game/RacingCanvas';
import {
  Terminal,
  Cpu,
  Mail,
  Globe,
  Github,
  Linkedin,
  Facebook,
  Copy,
  Check,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Code2,
  Database,
  ShieldCheck,
  Play,
  RotateCcw,
  Trophy,
  Sparkles,
  Server,
} from 'lucide-react';

type TerminalTab = 'whoami' | 'stack' | 'architecture';
type DevGameDifficulty = 'junior' | 'senior' | 'principal';

const DEV_CODE_PROMPTS: string[] = [
  'const lock = await redis.set(lockKey, userId, "NX", "PX", 3000);',
  'await this.contestRoomModel.deleteOne({ roomId, creatorUserId });',
  'socket.emit("race:progress", { roomId, progressPercent, wpm });',
  'const hash = await argon2.hash(password, { type: argon2.argon2id });',
];

const DEV_CARS = [
  { id: 'car_bmw_i7', label: 'BMW i7 M70' },
  { id: 'car_apex_valkyrie', label: 'GT3 RS' },
  { id: 'car_cyber_phantom', label: 'Prado J250' },
  { id: 'car_solaris_drift', label: 'Hummer EV' },
  { id: 'car_titan_apex', label: 'Defender 90' },
  { id: 'car_neon_viper', label: 'Apex X' },
];

const DIFFICULTY_SPEEDS: Record<DevGameDifficulty, { bot1: number; bot2: number; label: string }> = {
  junior: { bot1: 34, bot2: 26, label: 'Junior (34 WPM Bot)' },
  senior: { bot1: 58, bot2: 46, label: 'Senior (58 WPM Bot)' },
  principal: { bot1: 84, bot2: 72, label: 'Principal (84 WPM Bot)' },
};

export default function DeveloperPage() {
  // Dual-photo deck state: starts on 0 (farhad-1.jpg); hovering/moving/dragging reveals 1 (farhad-2.jpg)
  const [manualPhoto, setManualPhoto] = useState<0 | 1 | null>(null);
  const [hoverPeel, setHoverPeel] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [terminalTab, setTerminalTab] = useState<TerminalTab>('whoami');

  // Playable Game Mode state
  const [gameModeOpen, setGameModeOpen] = useState<boolean>(true);
  const [selectedCarId, setSelectedCarId] = useState<string>('car_bmw_i7');
  const [selectedTrack, setSelectedTrack] = useState<TrackTheme>('cyber_highway');
  const [difficulty, setDifficulty] = useState<DevGameDifficulty>('senior');
  const [snippetIdx, setSnippetIdx] = useState<number>(0);
  const [typedCode, setTypedCode] = useState<string>('');
  const [raceActive, setRaceActive] = useState<boolean>(false);
  const [raceFinished, setRaceFinished] = useState<boolean>(false);
  const [startTs, setStartTs] = useState<number | null>(null);
  const [liveWpm, setLiveWpm] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(100);
  const [mistakes, setMistakes] = useState<number>(0);
  const [bot1Progress, setBot1Progress] = useState<number>(0);
  const [bot2Progress, setBot2Progress] = useState<number>(0);
  const [finishPlacement, setFinishPlacement] = useState<number | null>(null);

  const gameSectionRef = useRef<HTMLElement | null>(null);
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const activeSnippet = DEV_CODE_PROMPTS[snippetIdx];
  const playerProgress = useMemo(
    () => (activeSnippet.length > 0 ? Math.min(100, (typedCode.length / activeSnippet.length) * 100) : 0),
    [typedCode.length, activeSnippet.length],
  );

  // Bot movement loop while raceActive && !raceFinished
  useEffect(() => {
    if (!raceActive || raceFinished) return;
    const speeds = DIFFICULTY_SPEEDS[difficulty];
    const interval = setInterval(() => {
      // Progress per 100ms proportional to snippet length (~60 chars)
      const charsPerMin1 = speeds.bot1 * 5;
      const pctPerTick1 = (charsPerMin1 / 600 / Math.max(activeSnippet.length, 45)) * 100;
      const charsPerMin2 = speeds.bot2 * 5;
      const pctPerTick2 = (charsPerMin2 / 600 / Math.max(activeSnippet.length, 45)) * 100;

      setBot1Progress((p) => Math.min(100, p + pctPerTick1));
      setBot2Progress((p) => Math.min(100, p + pctPerTick2));
    }, 100);
    return () => clearInterval(interval);
  }, [raceActive, raceFinished, difficulty, activeSnippet.length]);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('mi0223937@gmail.com');
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  const resetDevRace = (nextSnippet = false) => {
    setTypedCode('');
    setRaceActive(false);
    setRaceFinished(false);
    setStartTs(null);
    setLiveWpm(0);
    setAccuracy(100);
    setMistakes(0);
    setBot1Progress(0);
    setBot2Progress(0);
    setFinishPlacement(null);
    if (nextSnippet) {
      setSnippetIdx((i) => (i + 1) % DEV_CODE_PROMPTS.length);
    }
    setTimeout(() => codeInputRef.current?.focus(), 40);
  };

  const handleCodeType = (val: string) => {
    if (raceFinished) return;
    const now = Date.now();
    if (!raceActive && val.length > 0) {
      setRaceActive(true);
      setStartTs(now);
    }

    if (activeSnippet.startsWith(val)) {
      setTypedCode(val);
      const elapsedMin = startTs ? Math.max((now - startTs) / 60000, 0.015) : 0.02;
      const wpmNow = val.length > 1 ? Math.min(240, Math.round(val.length / 5 / elapsedMin)) : 0;
      setLiveWpm(wpmNow);
      const accNow = Math.max(50, Math.round(((val.length) / Math.max(val.length + mistakes, 1)) * 100));
      setAccuracy(accNow);

      if (val === activeSnippet) {
        setRaceFinished(true);
        setRaceActive(false);
        const botsAhead = (bot1Progress >= 100 ? 1 : 0) + (bot2Progress >= 100 ? 1 : 0);
        setFinishPlacement(1 + botsAhead);
      }
    } else {
      setMistakes((m) => m + 1);
      const accNow = Math.max(40, Math.round((typedCode.length / Math.max(typedCode.length + mistakes + 1, 1)) * 100));
      setAccuracy(accNow);
    }
  };

  const gameRacers: RacerVisualState[] = useMemo(() => {
    const list: RacerVisualState[] = [
      {
        userId: 'farhad_dev',
        username: 'YOU // Architect',
        carId: selectedCarId,
        progressPercent: playerProgress,
        speed: raceActive ? Math.max(55, liveWpm) : 0,
        nitroActive: liveWpm >= 65 && raceActive,
        rankPosition: 1,
        finished: raceFinished,
        isCurrentPlayer: true,
      },
      {
        userId: 'bot_prod',
        username: 'Prod_Deploy_Bot',
        carId: 'car_apex_valkyrie',
        progressPercent: bot1Progress,
        speed: raceActive ? DIFFICULTY_SPEEDS[difficulty].bot1 : 0,
        nitroActive: bot1Progress > 60 && bot1Progress < 95 && raceActive,
        rankPosition: 2,
        finished: bot1Progress >= 100,
      },
      {
        userId: 'bot_latency',
        username: 'Latency_Daemon',
        carId: 'car_neon_viper',
        progressPercent: bot2Progress,
        speed: raceActive ? DIFFICULTY_SPEEDS[difficulty].bot2 : 0,
        nitroActive: false,
        rankPosition: 3,
        finished: bot2Progress >= 100,
      },
    ];
    const sorted = [...list].sort((a, b) => b.progressPercent - a.progressPercent);
    return list.map((r) => ({
      ...r,
      rankPosition: sorted.findIndex((s) => s.userId === r.userId) + 1,
    }));
  }, [selectedCarId, playerProgress, raceActive, liveWpm, raceFinished, bot1Progress, bot2Progress, difficulty]);

  // Shows photo 0 first; moving mouse onto deck or dragging/selecting switches cleanly to photo 1
  const activeShownIndex: 0 | 1 = manualPhoto !== null ? manualPhoto : hoverPeel ? 1 : 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* ================= TOP MODE SWITCH & BREADCRUMB BAR ================= */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center space-x-3 font-mono text-xs">
          <span className="clip-esports-sm inline-flex items-center space-x-1.5 bg-accent/15 border border-accent/40 px-3 py-1 text-accent font-bold uppercase tracking-wider">
            <Terminal className="h-3.5 w-3.5" />
            <span>ENG_PROFILE // V1.0</span>
          </span>
          <span className="text-text-muted hidden sm:inline">
            Full-Stack Software Engineer &amp; System Architect
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setGameModeOpen(true);
              gameSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              setTimeout(() => codeInputRef.current?.focus(), 450);
            }}
            className="clip-esports-sm inline-flex items-center space-x-2 bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-primary/25 hover:brightness-110 transition-all"
          >
            <Gamepad2 className="h-4 w-4" />
            <span>Launch Dev Game Mode</span>
          </button>
          <Link
            href="/"
            className="clip-esports-sm border border-white/15 bg-surface px-3.5 py-2 text-xs font-mono font-bold text-text-muted hover:text-text hover:border-accent/40 transition-all"
          >
            &larr; Grid Home
          </Link>
        </div>
      </div>

      {/* ================= HERO: ENGINEER DOSSIER + INTERACTIVE DUAL PHOTO DECK ================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Interactive Dual Portrait Card (1st pic shown first, move/hover/slide reveals 2nd pic) */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div
            className="relative w-full max-w-[380px] aspect-[4/5] select-none"
            onMouseEnter={() => setHoverPeel(true)}
            onMouseLeave={() => {
              setHoverPeel(false);
            }}
          >
            {/* Ambient frame glow */}
            <div className="absolute -inset-1 rounded-3xl bg-gradient-to-br from-primary/30 via-accent/25 to-secondary/30 blur-lg opacity-60 pointer-events-none" />

            {/* Under-layer Photo #2 (Always waiting underneath) */}
            <motion.div
              onClick={() => setManualPhoto(0)}
              animate={{
                scale: activeShownIndex === 1 ? 1 : 0.95,
                rotate: activeShownIndex === 1 ? 0 : 2.5,
                opacity: activeShownIndex === 1 ? 1 : 0.72,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              className="absolute inset-0 rounded-2xl overflow-hidden border-2 border-accent/40 bg-surface-dark shadow-2xl"
            >
              <img
                src="/assets/developer/farhad-2.jpg"
                alt="Md. Farhadul Islam — Field Portrait"
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/75 border border-white/15 text-[10px] font-mono font-bold text-accent">
                02 // OUTDOOR EDITION
              </div>
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <div className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">
                  IDENTITY VERIFIED
                </div>
                <div className="font-display text-lg font-black">Md. Farhadul Islam</div>
                <div className="text-[11px] font-mono text-slate-300">Full-Stack Software Engineer</div>
              </div>
            </motion.div>

            {/* Top-layer Photo #1 (Shown first! Slides away on drag, hover, or toggle to reveal Photo #2) */}
            <motion.div
              drag="x"
              dragConstraints={{ left: -160, right: 160 }}
              dragElastic={0.35}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 45) {
                  setManualPhoto((prev) => ((prev ?? (hoverPeel ? 1 : 0)) === 0 ? 1 : 0));
                }
              }}
              onClick={() => setManualPhoto(activeShownIndex === 0 ? 1 : 0)}
              animate={
                activeShownIndex === 0
                  ? { x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }
                  : { x: 265, y: -14, rotate: 11, opacity: 0, scale: 0.92 }
              }
              transition={{ type: 'spring', stiffness: 240, damping: 22 }}
              style={{ pointerEvents: activeShownIndex === 0 ? 'auto' : 'none' }}
              className="absolute inset-0 rounded-2xl overflow-hidden border-2 border-white/20 bg-surface-dark shadow-2xl"
            >
              <img
                src="/assets/developer/farhad-1.jpg"
                alt="Md. Farhadul Islam — Studio Portrait"
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

              {/* HUD Corner Brackets */}
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/75 border border-accent/40 text-[10px] font-mono font-bold text-accent">
                01 // ARCHITECT DOSSIER
              </div>
              <div className="absolute top-3 right-3 px-2 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-mono font-bold text-emerald-300">
                ENG_01
              </div>

              <div className="absolute bottom-4 left-4 right-4 text-white flex items-end justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono text-accent uppercase tracking-widest">
                    FULL-STACK ENGINEER
                  </div>
                  <div className="font-display text-xl font-black leading-tight">Md. Farhadul Islam</div>
                </div>
                <span className="shrink-0 px-2 py-1 rounded bg-white/15 backdrop-blur-md text-[9px] font-mono text-slate-200">
                  Slide / Hover &rarr;
                </span>
              </div>
            </motion.div>
          </div>

          {/* Explicit Photo Deck Controls (works on desktop & mobile tap) */}
          <div className="mt-4 flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setManualPhoto(0)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-all flex items-center space-x-1 ${
                activeShownIndex === 0
                  ? 'border-accent bg-accent text-black'
                  : 'border-white/15 bg-surface text-text-muted hover:text-text'
              }`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Photo 01</span>
            </button>
            <span className="text-[10px] font-mono text-text-dim">Hover, drag, or switch</span>
            <button
              type="button"
              onClick={() => setManualPhoto(1)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-all flex items-center space-x-1 ${
                activeShownIndex === 1
                  ? 'border-accent bg-accent text-black'
                  : 'border-white/15 bg-surface text-text-muted hover:text-text'
              }`}
            >
              <span>Photo 02</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Engineering Bio, Verified Direct Links & Live Interactive CLI */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center space-x-2 text-xs font-mono font-bold text-accent uppercase tracking-widest">
              <Cpu className="h-4 w-4" />
              <span>SYSTEM ARCHITECT &amp; CREATOR OF KEYRUSH</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-text uppercase">
              Md. Farhadul Islam
            </h1>

            <p className="text-sm sm:text-base text-text-muted leading-relaxed">
              Full-Stack Software Engineer building real-time distributed web applications, low-latency multiplayer engines, interactive Three.js 3D experiences, and secure NestJS + Next.js + MongoDB + Redis architectures.
            </p>
          </div>

          {/* Direct Verified Contact & Social Channels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Email Card + Copy Button */}
            <div className="hud-panel rounded-xl p-3.5 flex items-center justify-between gap-2 border border-white/10">
              <a
                href="mailto:mi0223937@gmail.com"
                className="flex items-center space-x-3 min-w-0 group"
              >
                <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/30 text-primary flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-text-dim uppercase">Direct Email</div>
                  <div className="text-xs font-mono font-bold text-text group-hover:text-accent truncate">
                    mi0223937@gmail.com
                  </div>
                </div>
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                title="Copy Email"
                className="p-2 rounded-lg border border-white/10 bg-surface-light text-text-muted hover:text-accent transition-colors shrink-0"
              >
                {copiedEmail ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>

            {/* Portfolio */}
            <a
              href="https://farhadul.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="hud-panel rounded-xl p-3.5 flex items-center justify-between gap-2 border border-white/10 hover:border-accent/50 transition-all group"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-accent/15 border border-accent/30 text-accent flex items-center justify-center shrink-0">
                  <Globe className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-text-dim uppercase">Portfolio Website</div>
                  <div className="text-xs font-mono font-bold text-text group-hover:text-accent truncate">
                    farhadul.vercel.app
                  </div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-text-muted group-hover:text-accent shrink-0" />
            </a>

            {/* GitHub */}
            <a
              href="https://github.com/Farhadmu"
              target="_blank"
              rel="noopener noreferrer"
              className="hud-panel rounded-xl p-3.5 flex items-center justify-between gap-2 border border-white/10 hover:border-accent/50 transition-all group"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-surface-light border border-white/15 text-text flex items-center justify-center shrink-0">
                  <Github className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-text-dim uppercase">GitHub</div>
                  <div className="text-xs font-mono font-bold text-text group-hover:text-accent truncate">
                    github.com/Farhadmu
                  </div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-text-muted group-hover:text-accent shrink-0" />
            </a>

            {/* LinkedIn */}
            <a
              href="https://www.linkedin.com/in/farhadmu46/"
              target="_blank"
              rel="noopener noreferrer"
              className="hud-panel rounded-xl p-3.5 flex items-center justify-between gap-2 border border-white/10 hover:border-accent/50 transition-all group"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0">
                  <Linkedin className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-text-dim uppercase">LinkedIn</div>
                  <div className="text-xs font-mono font-bold text-text group-hover:text-accent truncate">
                    linkedin.com/in/farhadmu46
                  </div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-text-muted group-hover:text-accent shrink-0" />
            </a>

            {/* Facebook */}
            <a
              href="https://www.facebook.com/mdfarhadullislamfahim"
              target="_blank"
              rel="noopener noreferrer"
              className="sm:col-span-2 hud-panel rounded-xl p-3.5 flex items-center justify-between gap-2 border border-white/10 hover:border-accent/50 transition-all group"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                  <Facebook className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-text-dim uppercase">Facebook</div>
                  <div className="text-xs font-mono font-bold text-text group-hover:text-accent truncate">
                    facebook.com/mdfarhadullislamfahim
                  </div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-text-muted group-hover:text-accent shrink-0" />
            </a>
          </div>

          {/* Interactive Engineering Terminal Inspector */}
          <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#090e1a] text-slate-200 shadow-2xl font-mono">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0f172a] border-b border-white/10 text-[11px]">
              <div className="flex items-center space-x-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 text-slate-400">farhadul@keyrush-arch:~</span>
              </div>

              <div className="flex items-center space-x-1">
                {(['whoami', 'stack', 'architecture'] as TerminalTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setTerminalTab(tab)}
                    className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-colors ${
                      terminalTab === tab
                        ? 'bg-cyan-400 text-black'
                        : 'text-slate-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-5 text-xs leading-relaxed min-h-[175px]">
              <AnimatePresence mode="wait">
                {terminalTab === 'whoami' && (
                  <motion.div
                    key="whoami"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-2"
                  >
                    <div className="text-cyan-400">$ whoami --verbose</div>
                    <div>
                      <span className="text-slate-400">engineer:</span>{' '}
                      <span className="text-white font-bold">&quot;Md. Farhadul Islam&quot;</span>
                    </div>
                    <div>
                      <span className="text-slate-400">role:</span>{' '}
                      <span className="text-emerald-400">&quot;Full-Stack Software Engineer&quot;</span>
                    </div>
                    <div>
                      <span className="text-slate-400">focus:</span>{' '}
                      <span>&quot;Real-Time Systems, Multiplayer Architecture, 3D WebGL, Scalable APIs &amp; Security&quot;</span>
                    </div>
                    <div>
                      <span className="text-slate-400">portfolio:</span>{' '}
                      <a href="https://farhadul.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-sky-400 underline">
                        https://farhadul.vercel.app/
                      </a>
                    </div>
                  </motion.div>
                )}

                {terminalTab === 'stack' && (
                  <motion.div
                    key="stack"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-1.5"
                  >
                    <div className="text-cyan-400">$ cat engineering_stack.json</div>
                    <div>{'{'}</div>
                    <div className="pl-4">
                      <span className="text-sky-300">&quot;frontend&quot;</span>: [&quot;Next.js 15&quot;, &quot;React 19&quot;, &quot;TypeScript&quot;, &quot;Three.js WebGL&quot;, &quot;Tailwind CSS&quot;],
                    </div>
                    <div className="pl-4">
                      <span className="text-sky-300">&quot;backend&quot;</span>: [&quot;NestJS 10&quot;, &quot;Node.js&quot;, &quot;Socket.IO&quot;, &quot;REST APIs&quot;],
                    </div>
                    <div className="pl-4">
                      <span className="text-sky-300">&quot;database_cache&quot;</span>: [&quot;MongoDB Atlas&quot;, &quot;Mongoose ODM&quot;, &quot;Redis Distributed Locks &amp; TTL&quot;],
                    </div>
                    <div className="pl-4">
                      <span className="text-sky-300">&quot;security&quot;</span>: [&quot;Argon2id&quot;, &quot;JWT Rotation&quot;, &quot;Two-Role RBAC&quot;, &quot;Anti-Cheat Validation&quot;]
                    </div>
                    <div>{'}'}</div>
                  </motion.div>
                )}

                {terminalTab === 'architecture' && (
                  <motion.div
                    key="architecture"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-2"
                  >
                    <div className="text-cyan-400">$ keyrush --system-modules</div>
                    <div className="text-emerald-400">[OK] Private 3–7 Player Contest Rooms + 2-Room/15h Quota + Single-Room Lock</div>
                    <div className="text-emerald-400">[OK] 7 Custom Procedural Three.js Vehicles &amp; 6 Dynamic 3D Biomes</div>
                    <div className="text-emerald-400">[OK] Strict Word-Lock Typing Engine (EN + BN Unicode/IME) &amp; AI Coach</div>
                    <div className="text-emerald-400">[OK] Immutable Admin Audit Logs, 2FA &amp; Refresh Token Rotation</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* ================= ENGINEERING PILLARS STRIP ================= */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="hud-panel rounded-xl p-5 border border-white/10 space-y-2">
          <Code2 className="h-5 w-5 text-accent" />
          <h3 className="font-display text-sm font-bold text-text uppercase">Frontend &amp; 3D WebGL</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Next.js App Router, TypeScript, Framer Motion &amp; custom Three.js vehicle/circuit shaders.
          </p>
        </div>
        <div className="hud-panel rounded-xl p-5 border border-white/10 space-y-2">
          <Server className="h-5 w-5 text-primary" />
          <h3 className="font-display text-sm font-bold text-text uppercase">Realtime NestJS Core</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Modular REST services, Socket.IO multiplayer gateways, and server-authoritative scoring loops.
          </p>
        </div>
        <div className="hud-panel rounded-xl p-5 border border-white/10 space-y-2">
          <Database className="h-5 w-5 text-emerald-400" />
          <h3 className="font-display text-sm font-bold text-text uppercase">MongoDB &amp; Redis Locks</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Normalized Mongoose schemas, 15h TTL quotas, compound indexes &amp; atomic Redis room locks.
          </p>
        </div>
        <div className="hud-panel rounded-xl p-5 border border-white/10 space-y-2">
          <ShieldCheck className="h-5 w-5 text-secondary" />
          <h3 className="font-display text-sm font-bold text-text uppercase">AppSec &amp; Integrity</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Argon2id hashing, 2FA, JWT rotation, strict RBAC guards, and anti-cheat velocity checks.
          </p>
        </div>
      </section>

      {/* ================= PLAYABLE GAME MODE: ENGINEER CODE TURBO ================= */}
      <section
        ref={gameSectionRef}
        className="hud-panel hud-scanlines rounded-2xl border border-accent/35 overflow-hidden shadow-2xl"
      >
        {/* Game Mode Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 bg-surface-dark/70 border-b border-white/10">
          <div className="flex items-center space-x-3">
            <div className="clip-esports-sm w-9 h-9 bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="font-display text-lg sm:text-xl font-black text-text uppercase tracking-wide">
                  Game Mode: Dev Code Turbo
                </h2>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold">
                  PLAYABLE
                </span>
              </div>
              <p className="text-[11px] font-mono text-text-muted">
                Type real TypeScript / Redis / NestJS engineering lines to outrun Farhadul&apos;s AI Deploy Bots
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGameModeOpen((o) => !o)}
            className="px-3 py-1.5 rounded-lg border border-white/15 bg-surface text-xs font-mono font-bold text-text-muted hover:text-accent transition-colors"
          >
            {gameModeOpen ? 'Collapse Arena' : 'Open Game Mode'}
          </button>
        </div>

        {gameModeOpen && (
          <div className="p-4 sm:p-6 space-y-5">
            {/* Quick Garage & Difficulty Setup Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-text-dim mr-1">CAR:</span>
                {DEV_CARS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCarId(c.id)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-bold transition-all ${
                      selectedCarId === c.id
                        ? 'border-accent bg-accent text-black'
                        : 'border-white/10 bg-surface text-text-muted hover:text-text'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-text-dim mr-1">BOT LEVEL:</span>
                {(['junior', 'senior', 'principal'] as DevGameDifficulty[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setDifficulty(lvl);
                      resetDevRace(false);
                    }}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-bold uppercase transition-all ${
                      difficulty === lvl
                        ? 'border-primary bg-primary text-white'
                        : 'border-white/10 bg-surface text-text-muted hover:text-text'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Live 3D Circuit Viewport */}
            <div className="relative rounded-xl overflow-hidden border border-white/10 bg-surface-dark">
              <ThreeArena
                racers={gameRacers}
                raceStarted={raceActive || raceFinished}
                trackTheme={selectedTrack}
                minimalMode={true}
              />

              {/* Track Biome Quick Pill */}
              <div className="absolute bottom-3 left-3 z-20 flex flex-wrap gap-1.5">
                {TRACK_THEMES.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTrack(t.id)}
                    className={`px-2 py-1 rounded text-[10px] font-mono font-bold border backdrop-blur-md transition ${
                      selectedTrack === t.id
                        ? 'bg-accent text-black border-accent'
                        : 'bg-black/65 text-slate-200 border-white/15 hover:border-accent/50'
                    }`}
                  >
                    {t.name.split(' ')[0]}
                  </button>
                ))}
              </div>

              {/* Race Result Overlay Banner inside Game Mode */}
              {raceFinished && (
                <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <Trophy className={`h-10 w-10 ${finishPlacement === 1 ? 'text-amber-400' : 'text-accent'}`} />
                  <div className="font-display text-2xl sm:text-3xl font-black text-white uppercase">
                    {finishPlacement === 1 ? 'P1 // Production Deployed First!' : `Finished P${finishPlacement}`}
                  </div>
                  <div className="flex items-center space-x-4 font-mono text-xs text-slate-200">
                    <span>
                      Speed: <strong className="text-accent">{liveWpm} WPM</strong>
                    </span>
                    <span>
                      Accuracy: <strong className="text-emerald-400">{accuracy}%</strong>
                    </span>
                    <span>
                      Errors: <strong className="text-rose-400">{mistakes}</strong>
                    </span>
                  </div>
                  <div className="flex gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => resetDevRace(true)}
                      className="clip-esports-sm bg-gradient-to-r from-primary to-accent px-5 py-2 text-xs font-black uppercase text-white"
                    >
                      Next Code Challenge &rarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => resetDevRace(false)}
                      className="clip-esports-sm border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase text-white"
                    >
                      Retry Line
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Code Typing Telemetry Cockpit */}
            <div className="rounded-xl bg-[#090e1a] border border-white/10 p-4 space-y-3 font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-cyan-400 font-bold flex items-center space-x-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>TYPE ENGINEERING CODE TO RACE ({DIFFICULTY_SPEEDS[difficulty].label})</span>
                </span>
                <div className="flex items-center space-x-4 text-slate-300">
                  <span>
                    WPM: <strong className="text-cyan-400">{liveWpm}</strong>
                  </span>
                  <span>
                    ACC: <strong className="text-emerald-400">{accuracy}%</strong>
                  </span>
                  <span>
                    PROGRESS: <strong className="text-white">{Math.round(playerProgress)}%</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => resetDevRace(true)}
                    className="inline-flex items-center space-x-1 text-slate-400 hover:text-cyan-400"
                    title="Switch snippet / Reset"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>New Snippet</span>
                  </button>
                </div>
              </div>

              {/* Code Highlight Box */}
              <div
                onClick={() => codeInputRef.current?.focus()}
                className="rounded-lg bg-black/50 border border-white/10 px-4 py-3 text-xs sm:text-sm tracking-wide break-all select-none"
              >
                <span className="text-emerald-400 font-bold">{typedCode}</span>
                <span className="typing-caret mx-0.5" />
                <span className="text-slate-400">{activeSnippet.slice(typedCode.length)}</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={codeInputRef}
                  type="text"
                  value={typedCode}
                  onChange={(e) => handleCodeType(e.target.value)}
                  disabled={raceFinished}
                  placeholder="Click here and start typing the code line above to launch your car..."
                  aria-label="Developer code turbo typing input"
                  className="flex-1 rounded-lg border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-xs sm:text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={() => resetDevRace(false)}
                  className="clip-esports-sm px-4 py-2.5 bg-surface-light border border-white/15 text-xs font-bold text-text hover:border-accent/50 flex items-center space-x-1.5"
                >
                  <Play className="h-3.5 w-3.5 text-accent" />
                  <span>Restart</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
