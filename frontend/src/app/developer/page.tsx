'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import VehicleEngineViewer from '../../components/VehicleEngineViewer';
import { TRACK_THEMES } from '../../game/three/TrackCatalog';
import { VehicleCustomizationConfig } from '../../game/three/VehicleFactory';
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
  Code2,
  Database,
  ShieldCheck,
  Server,
  Car,
  Layers,
  GitBranch,
  Lock,
  Radio,
  Compass,
  Gauge,
} from 'lucide-react';

type TerminalTab = 'whoami' | 'stack' | 'architecture';
type DbCategory = 'ALL' | 'IDENTITY' | 'TYPING' | 'MULTIPLAYER' | 'GARAGE' | 'REDIS';

interface DbEntityDoc {
  name: string;
  category: Exclude<DbCategory, 'ALL'>;
  kind: 'Strong' | 'Weak' | 'Subclass' | 'Master' | 'Runtime';
  pk: string;
  fkOrOwner: string;
  indexesAndRules: string;
}

const DB_ENTITIES: DbEntityDoc[] = [
  {
    name: 'USERS',
    category: 'IDENTITY',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'Superclass -> {PLAYER, ADMIN}',
    indexesAndRules: 'UNIQUE username, email; Argon2id passwordHash; 2FA & lockout counter',
  },
  {
    name: 'PLAYER / ADMIN (Specialisation)',
    category: 'IDENTITY',
    kind: 'Subclass',
    pk: 'user_id -> USERS._id',
    fkOrOwner: 'Disjoint, Total on USERS.roles',
    indexesAndRules: 'Strict 2-role RBAC: ADMIN blocked from gameplay endpoints & sockets',
  },
  {
    name: 'PROFILES',
    category: 'IDENTITY',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'UNIQUE FK userId -> USERS._id',
    indexesAndRules: 'Level, XP, Rank, ELO rating & tier, selectedCarId, unlockedCars[]',
  },
  {
    name: 'PLAYER_STATS',
    category: 'IDENTITY',
    kind: 'Weak',
    pk: '(userId) inside PROFILES',
    fkOrOwner: 'Owner: PROFILES',
    indexesAndRules: 'totalRaces, wins, losses, bestWpm, averageWpm, winRate (derived)',
  },
  {
    name: 'SESSIONS',
    category: 'IDENTITY',
    kind: 'Weak',
    pk: '_id (ObjectId)',
    fkOrOwner: 'FK userId -> USERS._id',
    indexesAndRules: 'Hashed refresh tokens, device IP/UA, isRevoked, TTL auto-purge expiresAt',
  },
  {
    name: 'AUDIT_LOGS',
    category: 'IDENTITY',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'FK actorId -> USERS._id',
    indexesAndRules: 'Immutable trail for auth, role switches, suspensions & moderation actions',
  },
  {
    name: 'TYPING_PASSAGES',
    category: 'TYPING',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'Independent Catalog',
    indexesAndRules: 'English & Bangla Unicode/IME passages indexed by language, difficulty, wordCount',
  },
  {
    name: 'TYPING_RESULTS',
    category: 'TYPING',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'FK userId, passageId',
    indexesAndRules: 'Stores Net/Raw WPM, accuracy, durationSeconds, unbroken character telemetry',
  },
  {
    name: 'KEY_MISSES',
    category: 'TYPING',
    kind: 'Weak',
    pk: '(resultId, char)',
    fkOrOwner: 'Owner: TYPING_RESULTS',
    indexesAndRules: 'Per-character error frequency map powering weakness heatmap diagnostics',
  },
  {
    name: 'AI_ANALYSES',
    category: 'TYPING',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'FK userId -> USERS._id',
    indexesAndRules: 'Coaching advice, weak-key breakdown, & deterministic heuristic fallback',
  },
  {
    name: 'CONTEST_ROOMS',
    category: 'MULTIPLAYER',
    kind: 'Strong',
    pk: 'roomId (UNIQUE Room Code)',
    fkOrOwner: 'FK creatorUserId, hostUserId',
    indexesAndRules: '3–7 racers cap; hidden from public list; creator-only permanent DB delete',
  },
  {
    name: 'ROOM_CREATION_RECORDS',
    category: 'MULTIPLAYER',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'FK userId -> USERS._id',
    indexesAndRules: 'TTL index expireAfterSeconds: 54000 (15h) enforcing max 2 rooms / 15h',
  },
  {
    name: 'RACE_RESULTS',
    category: 'MULTIPLAYER',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'FK roomId, passageId, winnerUserId',
    indexesAndRules: 'Official verified multiplayer finish times & podium telemetry',
  },
  {
    name: 'RACE_PARTICIPANTS',
    category: 'MULTIPLAYER',
    kind: 'Weak',
    pk: '(raceId, userId)',
    fkOrOwner: 'Owner: RACE_RESULTS',
    indexesAndRules: 'Placement 1–7, server-computed Net WPM, accuracy & anti-cheat anomaly flag',
  },
  {
    name: 'REPLAY_SNAPSHOTS',
    category: 'MULTIPLAYER',
    kind: 'Weak',
    pk: '(raceId, timeMs)',
    fkOrOwner: 'Owner: RACE_RESULTS',
    indexesAndRules: 'Timeline positions[{userId, progress, wpm, speed}] for race playback',
  },
  {
    name: 'VEHICLE_CATALOG',
    category: 'GARAGE',
    kind: 'Master',
    pk: 'carId (String)',
    fkOrOwner: '7 Unlocked Master Vehicles',
    indexesAndRules: 'Equal competitive physics across all 7 models (zero pay-to-win stats)',
  },
  {
    name: 'VEHICLE_CUSTOMIZATIONS',
    category: 'GARAGE',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'COMPOUND UNIQUE (userId, carId)',
    indexesAndRules: 'Stores paintColor, PBR finish, rimStyle, spoiler, underglow & nitro color',
  },
  {
    name: 'BATTLE_PASSES',
    category: 'GARAGE',
    kind: 'Strong',
    pk: '_id (ObjectId)',
    fkOrOwner: 'UNIQUE FK userId -> USERS._id',
    indexesAndRules: 'Season 1 (1–50 Tiers), FREE/PRO track & claimedTiers[] idempotency',
  },
  {
    name: 'REDIS_ROOM_LOCK_STORE',
    category: 'REDIS',
    kind: 'Runtime',
    pk: 'keyrush:room:* / keyrush:lock:*',
    fkOrOwner: 'Ephemeral TTL Keyspace',
    indexesAndRules: '3s room join mutex, 4h single-room-per-player lock, live socket presence',
  },
];

const ENGINE_VEHICLES = [
  {
    id: 'car_bmw_i7',
    name: 'BMW i7 M70',
    arch: 'bmw_i7 (Flagship Two-Tone EV Sedan)',
    paint: '#B96B42',
    exhaust: 'Dual Aero Diffuser (-0.56 / +0.56, Z -2.14)',
    rims: 'CyberMesh 14-Spoke + Matte Black Roof',
  },
  {
    id: 'car_cyber_phantom',
    name: 'Land Cruiser Prado J250',
    arch: 'prado_suv (Rugged 4x4 Expedition)',
    paint: '#F3F2EE',
    exhaust: 'Single Heavy Trail (+0.60, Y 0.34, Z -2.06)',
    rims: 'Matte Flare Arches & Trail Cladding',
  },
  {
    id: 'car_solaris_drift',
    name: 'GMC Hummer EV SUV',
    arch: 'hummer_ev (Moonshot Electric Super-Truck)',
    paint: '#6B786F',
    exhaust: 'CNC Star-Gear Torque (+0.64, Y 0.38)',
    rims: 'Illuminated LED Lightbar Grille',
  },
  {
    id: 'car_apex_valkyrie',
    name: 'Venom Lime GT3 RS',
    arch: 'gt3_coupe (Front-Mid Track Coupe)',
    paint: '#A3E635',
    exhaust: 'Quad Titanium Cluster (±0.36 / ±0.52)',
    rims: 'Carbon GT Wing & Twin-Spoke Alloy',
  },
  {
    id: 'car_titan_apex',
    name: 'Land Rover Defender 90',
    arch: 'defender_90 (Short-Wheelbase 4x4)',
    paint: '#6B7765',
    exhaust: 'Twin Overland Pipe (±0.52, Z -1.96)',
    rims: 'White Contrast Roof & Side Intake Grille',
  },
  {
    id: 'car_crimson_fury',
    name: 'Aurum Teardrop GT',
    arch: 'teardrop_mega (Bubble-Canopy Megacar)',
    paint: '#D4B475',
    exhaust: 'Center Oval Twin Thruster (±0.09)',
    rims: 'Carbon Roof Vent & Deep-Dish Alloy',
  },
  {
    id: 'car_neon_viper',
    name: 'Cerulean Apex X',
    arch: 'twin_haunch (Louvered Supercar)',
    paint: '#0EA5E9',
    exhaust: 'High-Mount Dual Nitro (±0.34, Z -2.06)',
    rims: 'Crimson Center-Lock Brakes & Cyber Split Wing',
  },
];

const FINISH_MODES: Array<{ id: VehicleCustomizationConfig['finish']; label: string }> = [
  { id: 'metallic', label: 'Metallic' },
  { id: 'gloss', label: 'High Gloss' },
  { id: 'matte', label: 'Matte' },
  { id: 'chrome', label: 'Chrome' },
  { id: 'iridescent', label: 'Iridescent' },
];

export default function DeveloperPage() {
  const [manualPhoto, setManualPhoto] = useState<0 | 1 | null>(null);
  const [hoverPeel, setHoverPeel] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [terminalTab, setTerminalTab] = useState<TerminalTab>('whoami');
  const [dbCategory, setDbCategory] = useState<DbCategory>('ALL');
  const [engineCarId, setEngineCarId] = useState<string>('car_bmw_i7');
  const [engineFinish, setEngineFinish] = useState<VehicleCustomizationConfig['finish']>('metallic');

  const activeShownIndex: 0 | 1 = manualPhoto !== null ? manualPhoto : hoverPeel ? 1 : 0;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('mi0223937@gmail.com');
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  const filteredEntities =
    dbCategory === 'ALL' ? DB_ENTITIES : DB_ENTITIES.filter((e) => e.category === dbCategory);

  const activeEngineCar =
    ENGINE_VEHICLES.find((v) => v.id === engineCarId) || ENGINE_VEHICLES[0];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-14 overflow-x-hidden">
      {/* ================= TOP ARCHITECT HEADER BAR ================= */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <span className="clip-esports-sm inline-flex items-center space-x-1.5 bg-accent/15 border border-accent/40 px-3 py-1 text-accent font-bold uppercase tracking-wider">
            <Terminal className="h-3.5 w-3.5" />
            <span>SYSTEM ARCHITECT &amp; ENGINEERING DOSSIER</span>
          </span>
          <span className="text-text-muted hidden sm:inline">
            Full-Stack Software Engineer • Distributed Systems • 3D WebGL
          </span>
        </div>

        <Link
          href="/"
          className="clip-esports-sm border border-white/15 bg-surface px-3.5 py-2 text-xs font-mono font-bold text-text-muted hover:text-text hover:border-accent/40 transition-all"
        >
          &larr; Back to Home
        </Link>
      </div>

      {/* ================= 1. PERSONAL IDENTITY + DUAL INTERACTIVE PHOTO DECK ================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Dual Interactive Portrait Deck (farhad-1.jpg first, hover/drag/click reveals farhad-2.jpg) */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div
            className="relative w-full max-w-[360px] aspect-[4/5] select-none"
            onMouseEnter={() => setHoverPeel(true)}
            onMouseLeave={() => setHoverPeel(false)}
          >
            <div className="absolute -inset-1 rounded-3xl bg-gradient-to-br from-primary/30 via-accent/25 to-secondary/30 blur-lg opacity-60 pointer-events-none" />

            {/* Under-layer Photo #2 */}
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
                02 // FIELD PORTRAIT
              </div>
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <div className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">
                  FULL-STACK SOFTWARE ENGINEER
                </div>
                <div className="font-display text-lg font-black">Md. Farhadul Islam</div>
              </div>
            </motion.div>

            {/* Top-layer Photo #1 */}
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
                  : { x: 255, y: -14, rotate: 11, opacity: 0, scale: 0.92 }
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
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/75 border border-accent/40 text-[10px] font-mono font-bold text-accent">
                01 // ARCHITECT DOSSIER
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

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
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
            <span className="text-[10px] font-mono text-text-dim">Hover, drag, or tap</span>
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

        {/* Right: Engineer Bio, Verified Social Matrix & Interactive System CLI */}
        <div className="lg:col-span-7 space-y-6 min-w-0">
          <div className="space-y-3">
            <div className="inline-flex items-center space-x-2 text-xs font-mono font-bold text-accent uppercase tracking-widest">
              <Cpu className="h-4 w-4" />
              <span>FULL-STACK SOFTWARE ENGINEER &amp; KEYRUSH ARCHITECT</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-text uppercase">
              Md. Farhadul Islam
            </h1>

            <p className="text-sm sm:text-base text-text-muted leading-relaxed">
              Full-Stack Software Engineer designing end-to-end TypeScript platforms: low-latency Socket.IO multiplayer servers, server-authoritative anti-cheat racing engines, Three.js WebGL showrooms, normalized MongoDB schemas, and distributed Redis lock architectures.
            </p>
          </div>

          {/* Verified Contact & Links */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="hud-panel rounded-xl p-3.5 flex items-center justify-between gap-2 border border-white/10">
              <a href="mailto:mi0223937@gmail.com" className="flex items-center space-x-3 min-w-0 group">
                <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/30 text-primary flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-text-dim uppercase">Email</div>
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
                  <div className="text-[10px] font-mono text-text-dim uppercase">Portfolio</div>
                  <div className="text-xs font-mono font-bold text-text group-hover:text-accent truncate">
                    https://farhadul.vercel.app/
                  </div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-text-muted group-hover:text-accent shrink-0" />
            </a>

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

            <a
              href="https://www.linkedin.com/in/farhadmu46/?isSelfProfile=true"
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

          {/* Interactive CLI Dossier */}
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

            <div className="p-4 sm:p-5 text-xs leading-relaxed min-h-[168px]">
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
                      <span className="text-sky-300">&quot;backend&quot;</span>: [&quot;NestJS 10&quot;, &quot;Socket.IO&quot;, &quot;Argon2id&quot;, &quot;JWT Rotation&quot;],
                    </div>
                    <div className="pl-4">
                      <span className="text-sky-300">&quot;data_layer&quot;</span>: [&quot;MongoDB Atlas 7&quot;, &quot;Mongoose ODM&quot;, &quot;Redis 7 Distributed Locks&quot;]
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
                    <div className="text-emerald-400">[OK] Strictly 2 Roles (PLAYER / ADMIN) enforced on REST &amp; WebSocket guards</div>
                    <div className="text-emerald-400">[OK] Private 3–7P Contests + 2 Rooms/15h TTL Quota + Creator-Only Delete</div>
                    <div className="text-emerald-400">[OK] Word-Serial Typing Engine (EN &amp; BN Unicode) + 3D Vehicle Physics</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. FULL SYSTEM ARCHITECTURE ================= */}
      <section className="space-y-6">
        <div className="border-b border-white/10 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-accent flex items-center space-x-1.5">
              <Layers className="h-3.5 w-3.5" />
              <span>PART 01 // FULL SYSTEM ARCHITECTURE</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-text mt-1 uppercase">
              End-to-End Platform Engineering
            </h2>
          </div>
          <span className="text-xs font-mono text-text-muted">Vercel Client &harr; Render NestJS &harr; MongoDB + Redis</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Layer 1 */}
          <div className="hud-panel rounded-2xl p-6 border border-primary/30 space-y-4">
            <div className="flex items-center justify-between">
              <Code2 className="h-6 w-6 text-primary" />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/15 text-primary font-bold">
                PRESENTATION + 3D
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-text">Next.js 15 &amp; Three.js Client</h3>
            <ul className="space-y-2 text-xs text-text-muted font-mono">
              <li>&bull; App Router + Dark/Light Theme Engine</li>
              <li>&bull; International Word-Locked TypingEngine (EN + BN IME)</li>
              <li>&bull; ThreeArena (60 FPS, 10-lane auto road widening)</li>
              <li>&bull; ThreeGarage PBR Showroom + 5 Camera Presets</li>
            </ul>
          </div>

          {/* Layer 2 */}
          <div className="hud-panel rounded-2xl p-6 border border-accent/30 space-y-4">
            <div className="flex items-center justify-between">
              <Server className="h-6 w-6 text-accent" />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-accent/15 text-accent font-bold">
                CORE + REALTIME
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-text">NestJS 10 &amp; Socket.IO Gateway</h3>
            <ul className="space-y-2 text-xs text-text-muted font-mono">
              <li>&bull; Modular APIs: Auth, Users, Typing, Racing, Multiplayer, AI, Audit</li>
              <li>&bull; /racing WebSocket namespace with sequence &amp; buffer validation</li>
              <li>&bull; Server-authoritative WPM, Accuracy &amp; &gt;220 WPM Anti-Cheat</li>
              <li>&bull; Strict 2-Role Guard (PLAYER vs ADMIN) across REST &amp; WS</li>
            </ul>
          </div>

          {/* Layer 3 */}
          <div className="hud-panel rounded-2xl p-6 border border-emerald-500/30 space-y-4">
            <div className="flex items-center justify-between">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold">
                SECURITY + CONCURRENCY
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-text">Auth, Quota &amp; Lock Guarantees</h3>
            <ul className="space-y-2 text-xs text-text-muted font-mono">
              <li>&bull; Argon2id hashing, TOTP 2FA &amp; refresh token rotation</li>
              <li>&bull; Private rooms hidden unless created or joined via Room Code</li>
              <li>&bull; Rolling 15h 2-room limit &amp; creator-only DB hard delete</li>
              <li>&bull; Atomic Redis lock preventing multi-room concurrent joins</li>
            </ul>
          </div>
        </div>

        {/* Request & Realtime Telemetry Flow Strip */}
        <div className="hud-panel rounded-2xl p-5 border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
            <div className="flex items-center space-x-2 text-accent font-bold">
              <Radio className="h-4 w-4 animate-pulse" />
              <span>LIVE SYSTEM PIPELINE:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {[
                '1. Keystroke Input',
                '2. Word Lock Validation',
                '3. Socket Sequence Check',
                '4. Redis Atomic Room Lock',
                '5. Authoritative WPM / Speed',
                '6. MongoDB Persistent Ledger',
              ].map((step) => (
                <span
                  key={step}
                  className="px-2.5 py-1 rounded-lg bg-surface-dark border border-white/10 text-text-muted"
                >
                  {step}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= 3. DATABASE DESIGN & SCHEMA ARCHITECTURE ================= */}
      <section className="space-y-6">
        <div className="border-b border-white/10 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-400 flex items-center space-x-1.5">
              <Database className="h-3.5 w-3.5" />
              <span>PART 02 // DATABASE DESIGN &amp; ER SCHEMA</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-text mt-1 uppercase">
              20 Logical Tables, Weak Entities &amp; Redis Stores
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
            {(
              [
                { id: 'ALL', label: 'All (19 Entries / 20 Models)' },
                { id: 'IDENTITY', label: 'Identity & Auth' },
                { id: 'TYPING', label: 'Typing & AI' },
                { id: 'MULTIPLAYER', label: 'Rooms & Races' },
                { id: 'GARAGE', label: 'Garage & Pass' },
                { id: 'REDIS', label: 'Redis Locks' },
              ] as Array<{ id: DbCategory; label: string }>
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setDbCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg border font-bold transition ${
                  dbCategory === cat.id
                    ? 'bg-emerald-500 text-black border-emerald-400'
                    : 'bg-surface border-white/10 text-text-muted hover:text-text'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Compact Architectural ER Relationship Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
          <div className="hud-panel rounded-xl p-4 border border-white/10 space-y-1">
            <div className="text-accent font-bold flex items-center space-x-1.5">
              <GitBranch className="h-3.5 w-3.5" />
              <span>Disjoint Total Specialisation</span>
            </div>
            <p className="text-text-muted text-[11px]">
              USERS &rarr; &#123;PLAYER, ADMIN&#125; strictly isolates competitive gameplay permissions from platform oversight.
            </p>
          </div>
          <div className="hud-panel rounded-xl p-4 border border-white/10 space-y-1">
            <div className="text-amber-400 font-bold flex items-center space-x-1.5">
              <Lock className="h-3.5 w-3.5" />
              <span>15-Hour TTL Quota Persistence</span>
            </div>
            <p className="text-text-muted text-[11px]">
              ROOM_CREATION_RECORDS expire at 54,000s so deleting a room never bypasses the 2-rooms / 15h limit.
            </p>
          </div>
          <div className="hud-panel rounded-xl p-4 border border-white/10 space-y-1">
            <div className="text-primary font-bold flex items-center space-x-1.5">
              <Database className="h-3.5 w-3.5" />
              <span>5 Identifying Weak Entities</span>
            </div>
            <p className="text-text-muted text-[11px]">
              PLAYER_STATS, SESSIONS, KEY_MISSES, RACE_PARTICIPANTS, REPLAY_SNAPSHOTS depend on owner keys.
            </p>
          </div>
        </div>

        {/* Normalized Schema Matrix */}
        <div className="hud-panel rounded-2xl border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-surface-dark/80 border-b border-white/10 text-[10px] uppercase tracking-wider text-text-dim">
                <tr>
                  <th className="px-4 py-3">Entity / Collection</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Primary Key</th>
                  <th className="px-4 py-3">FK / Owner Relation</th>
                  <th className="px-4 py-3">Constraints, Indexes &amp; Business Rules</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredEntities.map((ent) => (
                  <tr key={ent.name} className="hover:bg-surface-light/40 transition-colors">
                    <td className="px-4 py-3 font-bold text-text whitespace-nowrap">{ent.name}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          ent.kind === 'Weak'
                            ? 'bg-amber-500/15 text-amber-400'
                            : ent.kind === 'Runtime'
                            ? 'bg-rose-500/15 text-rose-400'
                            : ent.kind === 'Subclass'
                            ? 'bg-secondary/15 text-secondary'
                            : 'bg-accent/15 text-accent'
                        }`}
                      >
                        {ent.kind}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-accent">{ent.pk}</td>
                    <td className="px-4 py-3 text-text-muted">{ent.fkOrOwner}</td>
                    <td className="px-4 py-3 text-text-muted font-sans text-xs">{ent.indexesAndRules}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ================= 4. 3D CAR & RACING ENGINE ================= */}
      <section className="space-y-6">
        <div className="border-b border-white/10 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-primary flex items-center space-x-1.5">
              <Car className="h-3.5 w-3.5" />
              <span>PART 03 // CUSTOM 3D VEHICLE &amp; RACING ENGINE</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-text mt-1 uppercase">
              Procedural Three.js Vehicles, Exhaust Physics &amp; Dynamic Roads
            </h2>
          </div>

          <Link
            href="/garage"
            className="clip-esports-sm inline-flex items-center space-x-1.5 border border-accent/40 bg-accent/10 px-4 py-2 text-xs font-bold text-accent hover:bg-accent hover:text-black transition self-start sm:self-auto"
          >
            <span>Open Full Player Garage</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Interactive Live 3D Vehicle Turntable Inspector */}
          <div className="lg:col-span-7 space-y-4">
            <VehicleEngineViewer carId={engineCarId} finish={engineFinish} />

            {/* Finish Material Selector */}
            <div className="hud-panel rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
              <span className="text-text-dim font-bold uppercase">PBR Shader Finish:</span>
              <div className="flex flex-wrap gap-1.5">
                {FINISH_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setEngineFinish(m.id)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-bold transition ${
                      engineFinish === m.id
                        ? 'border-accent bg-accent text-black'
                        : 'border-white/10 bg-surface text-text-muted hover:text-text'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Vehicle Chassis Selector & Telemetry Specs */}
          <div className="lg:col-span-5 space-y-4">
            <div className="hud-panel rounded-2xl p-5 border border-white/10 space-y-4">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-accent uppercase flex items-center space-x-1.5">
                  <Gauge className="h-4 w-4" />
                  <span>7 Distinct Vehicle Geometries</span>
                </span>
                <span className="text-emerald-400 font-bold">ZERO GLB DEPENDENCY</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {ENGINE_VEHICLES.map((v) => {
                  const selected = engineCarId === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setEngineCarId(v.id)}
                      className={`p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-accent bg-accent/15 shadow'
                          : 'border-white/10 bg-surface-dark/60 hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-text truncate">{v.name}</div>
                        <div className="text-[10px] font-mono text-text-muted truncate">{v.arch}</div>
                      </div>
                      <span
                        className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                        style={{ backgroundColor: v.paint }}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl bg-surface-dark/80 border border-white/10 p-3.5 font-mono text-[11px] space-y-1.5">
                <div>
                  <span className="text-text-dim">Active Chassis:</span>{' '}
                  <strong className="text-text">{activeEngineCar.name}</strong>
                </div>
                <div>
                  <span className="text-text-dim">Exhaust System:</span>{' '}
                  <span className="text-accent">{activeEngineCar.exhaust}</span>
                </div>
                <div>
                  <span className="text-text-dim">Signature Detail:</span>{' '}
                  <span className="text-text-muted">{activeEngineCar.rims}</span>
                </div>
              </div>
            </div>

            {/* Track Engine Specs */}
            <div className="hud-panel rounded-2xl p-5 border border-white/10 space-y-2.5 text-xs">
              <div className="flex items-center space-x-2 font-mono font-bold text-primary uppercase">
                <Compass className="h-4 w-4" />
                <span>TrackFactory Engine Highlights</span>
              </div>
              <p className="text-text-muted leading-relaxed">
                Road width scales automatically for 2–10 racers, signage billboards stay camera-aligned without mirrored text, wheels rotate proportionally to live WPM speed, and all {TRACK_THEMES.length} 3D track environments share deterministic finish-line geometry.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
