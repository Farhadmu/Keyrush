'use client';

import React, { useState, useEffect, useRef } from 'react';
import ThreeArena from '../../game/three/ThreeArena';
import { TrackTheme } from '../../game/three/TrackFactory';
import { RacerVisualState } from '../../game/RacingCanvas';
import TypingEngine from '../../features/typing/TypingEngine';
import { api, getCurrentUser } from '../../lib/api';
import { checkGamingAccess } from '../../lib/roleGuard';
import {
  RefreshCw,
  Play,
  Trophy,
  Users,
  FileText,
  Zap,
  Flag,
  Car,
  LogOut,
  ArrowLeft,
  Sliders,
  Globe,
  Gauge,
  Compass,
  Camera,
  Check,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';

const VEHICLE_CLASSES = [
  { id: 'car_cyber_phantom', name: 'Cyber Phantom GT' },
  { id: 'car_neon_viper', name: 'Neon Viper X' },
  { id: 'car_solaris_drift', name: 'Solaris Apex' },
  { id: 'car_crimson_fury', name: 'Crimson Fury RS' },
  { id: 'car_titan_apex', name: 'Titan Apex EV' },
  { id: 'car_apex_valkyrie', name: 'Apex Valkyrie' },
  { id: 'car_vortex_gt', name: 'Vortex GT Esports' },
];

const BOT_NAME_PREFIXES = [
  'Byte', 'Turbo', 'Algo', 'Neon', 'Apex', 'Cyber', 'Sonic', 'Quantum', 'Pixel', 'Hyper',
  'Shift', 'Velocity', 'Zero', 'Overclock', 'Grid', 'Chrono', 'Laser', 'Omega', 'Vortex', 'Phantom',
];
const BOT_NAME_SUFFIXES = [
  'Racer', 'Bot', 'Typist', 'Drifter', 'Ghost', 'Knight', 'Striker', 'Pilot', 'Runner', 'Demon',
  'Speed', 'Blaster', 'Driver', 'Pro', 'Ace', 'Master', 'Champion', 'Prime', 'Surge', 'Viper',
];

export interface FinishArrival {
  userId: string;
  username: string;
  carId: string;
  rank: number;
  finishTimeSeconds: number;
  wpm: number;
  accuracy?: number;
  isCurrentPlayer: boolean;
}

function generateBotRoster(
  count: number,
  playerUsername: string,
  playerCarId: string,
  playerSlot: number = 1,
  difficulty: string = 'MEDIUM',
): (RacerVisualState & { targetWpm: number })[] {
  const safeCount = Math.max(2, Math.min(10, count));
  const list: (RacerVisualState & { targetWpm: number })[] = [];
  const targetSlot = Math.max(1, Math.min(safeCount, playerSlot));
  const diff = (difficulty || 'MEDIUM').toUpperCase();

  for (let slot = 1; slot <= safeCount; slot++) {
    if (slot === targetSlot) {
      list.push({
        userId: 'player_me',
        username: playerUsername || 'You',
        carId: playerCarId || 'car_cyber_phantom',
        progressPercent: 0,
        speed: 0,
        nitroActive: false,
        rankPosition: slot,
        finished: false,
        isCurrentPlayer: true,
        targetWpm: 0,
      });
    } else {
      const botIdx = slot > targetSlot ? slot - 1 : slot;
      const pIndex = (botIdx * 7 + 3) % BOT_NAME_PREFIXES.length;
      const sIndex = (botIdx * 11 + 5) % BOT_NAME_SUFFIXES.length;
      const botName = `${BOT_NAME_PREFIXES[pIndex]}${BOT_NAME_SUFFIXES[sIndex]} #${slot} [AI]`;
      const carId = VEHICLE_CLASSES[botIdx % VEHICLE_CLASSES.length].id;

      // Difficulty-calibrated AI speed bands
      let minWpm = 45;
      let spanWpm = 22;
      if (diff === 'EASY') {
        minWpm = 22;
        spanWpm = 16; // 22-38 WPM: beginner friendly
      } else if (diff === 'ADVANCED' || diff === 'HARD') {
        minWpm = 74;
        spanWpm = 32; // 74-106 WPM: competitive pro challenge
      }

      const tierRatio = (safeCount - ((botIdx - 1) % safeCount)) / safeCount;
      const targetWpm = Math.round(minWpm + tierRatio * spanWpm + Math.random() * 4);

      list.push({
        userId: `bot_${slot}`,
        username: botName,
        carId,
        progressPercent: 0,
        speed: 0,
        nitroActive: false,
        rankPosition: slot,
        finished: false,
        targetWpm,
      });
    }
  }

  return list;
}

export default function PracticePage() {
  // Phase state machine: SETUP -> ARENA (distraction-free) -> RESULT
  const [phase, setPhase] = useState<'SETUP' | 'ARENA' | 'RESULT'>('SETUP');

  // Setup details configured BEFORE entering main practice board
  const [language, setLanguage] = useState<'EN' | 'BN'>('EN');
  const [difficulty, setDifficulty] = useState<string>('MEDIUM');
  const [targetWordCount, setTargetWordCount] = useState<number>(50);
  const [customPassageText, setCustomPassageText] = useState<string>('');
  const [customNotice, setCustomNotice] = useState<string | null>(null);
  const [showCustomWords, setShowCustomWords] = useState<boolean>(false);
  const [isCustomPassage, setIsCustomPassage] = useState<boolean>(false);

  const [gridSize, setGridSize] = useState<number>(4);
  const [customGridInput, setCustomGridInput] = useState<string>('4');
  const [showCustomGrid, setShowCustomGrid] = useState<boolean>(false);
  const [playerStartingSlot, setPlayerStartingSlot] = useState<number>(1);
  const [trackTheme, setTrackTheme] = useState<TrackTheme>('neon_city');
  const [cameraMode, setCameraMode] = useState<'chase' | 'hood'>('chase');

  const [playerName, setPlayerName] = useState<string>('You');
  const [playerCar, setPlayerCar] = useState<string>('car_cyber_phantom');

  const [passage, setPassage] = useState<{
    id: string;
    title: string;
    content: string;
    language: string;
    wordCount?: number;
  }>({
    id: 'default',
    title: 'Neon Velocity Circuit (50 Words)',
    content:
      'The cybernetic engines hum with electric potential as racers assemble on the neon track. Every keystroke fires high-voltage current through the transmission, propelling each vehicle with fierce acceleration toward the holographic finish arch.',
    language: 'EN',
    wordCount: 35,
  });

  const [raceStarted, setRaceStarted] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [results, setResults] = useState<any | null>(null);
  const [isLoadingPassage, setIsLoadingPassage] = useState(false);

  const [finishers, setFinishers] = useState<FinishArrival[]>([]);
  const finishersRef = useRef<FinishArrival[]>([]);
  const raceStartTimestampRef = useRef<number>(0);
  const lastKeystrokeTimeRef = useRef<number>(0);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [racers, setRacers] = useState<(RacerVisualState & { targetWpm: number })[]>(() =>
    generateBotRoster(4, 'You', 'car_cyber_phantom', 1, 'MEDIUM'),
  );

  useEffect(() => {
    const access = checkGamingAccess();
    if (!access.allowed && access.redirectUrl) {
      window.location.href = access.redirectUrl;
      return;
    }

    const user = getCurrentUser();
    if (user) {
      setPlayerName(user.username);
      setRacers((prev) =>
        prev.map((r) => (r.isCurrentPlayer ? { ...r, username: user.username } : r)),
      );
    }

    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase === 'SETUP') {
      setRacers(generateBotRoster(gridSize, playerName, playerCar, playerStartingSlot, difficulty));
    }
  }, [gridSize, playerName, playerCar, playerStartingSlot, difficulty, phase]);

  const generateLocalPassage = (lang: string, targetWords: number, diff: string = difficulty): string => {
    const isBn = lang.toUpperCase() === 'BN';
    const normDiff = (diff || 'MEDIUM').toUpperCase();
    const enPools: Record<string, string[]> = {
      EASY: [
        'Fast hands and calm eyes win the sprint down the bright open road.',
        'Keep your eyes on each clean word and let every tap stay smooth.',
        'Blue lights glow on the track while cars glide toward the line.',
        'Good focus builds real speed over time with steady daily typing.',
        'Simple words let new drivers pick up pace and finish with high accuracy.',
        'Stay cool on the straight track and tap each space right on beat.',
      ],
      MEDIUM: [
        'The cybernetic racing machines lined up along the starting grid with engines roaring.',
        'Neon light reflected across the polished carbon fiber chassis of the high-speed vehicles.',
        'Every keystroke transmitted electric impulse signals directly into the hyper-drive transmission.',
        'Mastering keystroke rhythm and timing separates casual drivers from elite esports champions.',
        'Nitro boosters ignited with a blast of plasma, propelling the racer past the competition.',
        'Precision accuracy is the ultimate weapon on this circuit where split seconds dictate victory.',
      ],
      ADVANCED: [
        'Telemetry diagnostics synchronized sub-millisecond throttle modulation across carbon-kevlar aerodynamic diffusers.',
        'High-frequency keystroke choreography demands uncompromising neuro-muscular calibration under extreme competitive pressure.',
        'Electro-magnetic propulsion architectures leverage superconducting coils to sustain maximum velocity without thermal throttling.',
        'Asymmetric turbo-charged manifolds stabilized traction telemetry throughout relentless hairpin deceleration sequences.',
      ],
    };
    const bnPools: Record<string, string[]> = {
      EASY: [
        'সবুজ মাঠে সোনার ধান দোলে আর পাখিরা আকাশে উড়ে যায়।',
        'নদীর ধারে ছোট গ্রাম আর শান্ত বাতাসে মন ভরে যায়।',
        'প্রতিদিন ভালো করে কাজ করলে হাতে দ্রুত গতি চলে আসে।',
        'সহজ শব্দ দিয়ে শুরু করলে ভুল কমে আর আত্মবিশ্বাস বাড়ে।',
      ],
      MEDIUM: [
        'পদ্মা মেঘনা যমুনা ও সুরমা নদীর কলতানে মুখরিত আমাদের এই রূপসী বাংলা।',
        'ডিজিটাল যুগে তরুণ প্রজন্মের মেধা ও উদ্ভাবনী শক্তি দেশকে এগিয়ে নিচ্ছে।',
        'দ্রুত ও নির্ভুল টাইপিং দক্ষতা আধুনিক তথ্যপ্রযুক্তির যুগে এক বড় শক্তি।',
        'সাইবার স্পিডওয়েতে প্রতিটি নির্ভুল অক্ষরের ছোঁয়ায় গাড়ির গতি বাড়তে থাকে।',
      ],
      ADVANCED: [
        'উচ্চগতিসম্পন্ন প্রযুক্তিনির্ভর প্রতিযোগিতায় নির্ভুলতা, ছন্দবদ্ধতা এবং তাৎক্ষণিক একাগ্রতার সমন্বয় অপরিহার্য।',
        'মহাকাশ গবেষণা, কৃত্রিম বুদ্ধিমত্তা ও কোয়ান্টাম কম্পিউটিংয়ের উদ্ভাবন বিশ্বব্যবস্থায় অভূতপূর্ব পরিবর্তন আনছে।',
        'অবিরাম অধ্যবসায় ও সুশৃঙ্খল অনুশীলনের মাধ্যমে জটিল যুক্তাক্ষর ও দীর্ঘ বাক্য নির্ভুলভাবে সম্পন্ন করা সম্ভব।',
      ],
    };
    const poolGroup = isBn ? bnPools : enPools;
    const pool = poolGroup[normDiff] || poolGroup.MEDIUM;
    let assembled = '';
    let count = 0;
    let idx = 0;
    while (count < targetWords) {
      const sentence = pool[idx % pool.length];
      assembled = assembled ? `${assembled} ${sentence}` : sentence;
      count = assembled.trim().split(/\s+/).length;
      idx++;
      if (count >= targetWords) break;
    }
    return assembled.trim().split(/\s+/).slice(0, Math.max(10, targetWords)).join(' ');
  };

  const applyCustomPassage = () => {
    const cleaned = customPassageText.normalize('NFC').trim().replace(/\s+/g, ' ');
    const words = cleaned ? cleaned.split(' ').filter(Boolean) : [];
    if (words.length < 3) {
      setCustomNotice('Please enter or paste at least 3 words for your custom race.');
      return;
    }
    setCustomNotice(`Custom text active (${words.length} words) — ready to race!`);
    setIsCustomPassage(true);
    setTargetWordCount(words.length);
    setPassage({
      id: 'custom_' + Date.now(),
      title: `Custom Practice Text (${words.length} Words)`,
      content: cleaned,
      language,
      wordCount: words.length,
    });
  };

  const loadPassage = async (lang: string = language, diff: string = difficulty, words: number = targetWordCount) => {
    if (phase === 'ARENA') return;
    setIsCustomPassage(false);
    setCustomNotice(null);
    setIsLoadingPassage(true);
    try {
      const data = await api.getRandomPassage(lang, diff, words);
      if (data && data.content) {
        setPassage({
          id: (data as any)._id || 'p_' + Date.now(),
          title: data.title || `${words} Words Circuit (${diff})`,
          content: data.content,
          language: data.language || lang,
          wordCount: data.wordCount || data.content.trim().split(/\s+/).length,
        });
      }
    } catch {
      const fallbackTitle =
        lang === 'BN' ? `রূপসী বাঙলা সার্কিট • ${diff} (${words} Words)` : `Neon Velocity Circuit • ${diff} (${words} Words)`;
      setPassage({
        id: 'p_local_' + Date.now(),
        title: fallbackTitle,
        content: generateLocalPassage(lang, words, diff),
        language: lang,
        wordCount: words,
      });
    } finally {
      setIsLoadingPassage(false);
    }
  };

  const resetToSetup = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setRaceStarted(false);
    setCountdown(null);
    setResults(null);
    setFinishers([]);
    finishersRef.current = [];
    lastKeystrokeTimeRef.current = 0;
    setRacers(generateBotRoster(gridSize, playerName, playerCar, playerStartingSlot, difficulty));
    setPhase('SETUP');
  };

  const startRaceCountdown = () => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    setRaceStarted(false);
    setResults(null);
    setFinishers([]);
    finishersRef.current = [];
    lastKeystrokeTimeRef.current = 0;
    setRacers(generateBotRoster(gridSize, playerName, playerCar, playerStartingSlot, difficulty));

    // Enter distraction-free Arena screen immediately
    setPhase('ARENA');
    setCountdown(3);

    countdownTimerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setRaceStarted(true);
          raceStartTimestampRef.current = Date.now();
          lastKeystrokeTimeRef.current = 0;
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Bot simulation loop during active race (continues in RESULT phase too so finish list updates live)
  useEffect(() => {
    if (!raceStarted || phase === 'SETUP') return;

    const passageLength = Math.max(50, passage.content.length);
    const intervalMs = 100;
    const intervalSec = intervalMs / 1000;

    const botInterval = setInterval(() => {
      setRacers((prev) => {
        const updated = prev.map((r) => {
          if (r.isCurrentPlayer || r.finished) return r;

          const jitter = (Math.random() - 0.5) * 0.2;
          const currentWpm = Math.max(25, r.targetWpm * (1 + jitter));
          const charsPerSec = (currentWpm * 5) / 60;
          const charsThisTick = charsPerSec * intervalSec;
          const advancePercent = (charsThisTick / passageLength) * 100;

          const newProgress = Math.min(100, r.progressPercent + advancePercent);
          const finished = newProgress >= 100;
          const nitroActive = newProgress > 35 && newProgress < 65 && r.targetWpm >= 75;
          const speed = finished ? 0 : Math.round(20 + currentWpm * 2.6 * (nitroActive ? 1.25 : 1.0));

          if (finished && !r.finished) {
            const timeSec = Number(((Date.now() - raceStartTimestampRef.current) / 1000).toFixed(1));
            if (!finishersRef.current.some((f) => f.userId === r.userId)) {
              const arrival: FinishArrival = {
                userId: r.userId,
                username: r.username,
                carId: r.carId,
                rank: finishersRef.current.length + 1,
                finishTimeSeconds: timeSec,
                wpm: Math.round(currentWpm),
                isCurrentPlayer: false,
              };
              finishersRef.current = [...finishersRef.current, arrival];
              setFinishers(finishersRef.current);
            }
          }

          return {
            ...r,
            progressPercent: newProgress,
            speed,
            nitroActive,
            finished,
          };
        });

        const sorted = [...updated].sort((a, b) => b.progressPercent - a.progressPercent);
        sorted.forEach((r, idx) => {
          const match = updated.find((x) => x.userId === r.userId);
          if (match) match.rankPosition = idx + 1;
        });

        return updated;
      });
    }, intervalMs);

    return () => clearInterval(botInterval);
  }, [raceStarted, phase, passage.content.length]);

  const handleTypingProgress = (data: any) => {
    lastKeystrokeTimeRef.current = Date.now();

    setRacers((prev) => {
      const updated = prev.map((r) => {
        if (!r.isCurrentPlayer) return r;
        const nitroActive = data.streak >= 20;
        const speed = data.hasError
          ? 0
          : Math.round(25 + data.netWpm * 2.6 * (nitroActive ? 1.25 : 1.0));

        const progressPercent = Math.min((data.unbrokenCorrectChars / passage.content.length) * 100, 100);
        const finished = data.isFinished || progressPercent >= 100;

        if (finished && !r.finished) {
          const timeSec = Number(((Date.now() - raceStartTimestampRef.current) / 1000).toFixed(1));
          if (!finishersRef.current.some((f) => f.userId === r.userId)) {
            const arrival: FinishArrival = {
              userId: r.userId,
              username: playerName,
              carId: playerCar,
              rank: finishersRef.current.length + 1,
              finishTimeSeconds: timeSec,
              wpm: Math.round(data.netWpm),
              accuracy: data.accuracy,
              isCurrentPlayer: true,
            };
            finishersRef.current = [...finishersRef.current, arrival];
            setFinishers(finishersRef.current);
          }
        }

        return {
          ...r,
          progressPercent,
          speed: finished ? 0 : speed,
          nitroActive,
          finished,
        };
      });

      const sorted = [...updated].sort((a, b) => b.progressPercent - a.progressPercent);
      sorted.forEach((r, idx) => {
        const match = updated.find((x) => x.userId === r.userId);
        if (match) match.rankPosition = idx + 1;
      });

      return updated;
    });
  };

  // Idle Deceleration Effect
  useEffect(() => {
    if (!raceStarted || phase !== 'ARENA') return;

    const idleTimer = setInterval(() => {
      const timeSinceKeystroke = Date.now() - lastKeystrokeTimeRef.current;
      if (timeSinceKeystroke > 800 && lastKeystrokeTimeRef.current > 0) {
        setRacers((prev) =>
          prev.map((r) => {
            if (r.isCurrentPlayer && !r.finished && r.speed > 0) {
              return { ...r, speed: 0 };
            }
            return r;
          }),
        );
      }
    }, 150);

    return () => clearInterval(idleTimer);
  }, [raceStarted, phase]);

  // Player finishes -> move directly to dedicated Result screen
  const handleTypingComplete = (finalMetrics: any) => {
    const timeSec = finalMetrics.durationSeconds || Number(((Date.now() - raceStartTimestampRef.current) / 1000).toFixed(1));
    if (!finishersRef.current.some((f) => f.isCurrentPlayer)) {
      const arrival: FinishArrival = {
        userId: 'player_me',
        username: playerName,
        carId: playerCar,
        rank: finishersRef.current.length + 1,
        finishTimeSeconds: timeSec,
        wpm: Math.round(finalMetrics.netWpm),
        accuracy: finalMetrics.accuracy,
        isCurrentPlayer: true,
      };
      finishersRef.current = [...finishersRef.current, arrival];
      setFinishers(finishersRef.current);
    }

    const myFinish = finishersRef.current.find((f) => f.isCurrentPlayer);
    const playerRank = myFinish?.rank || 1;

    setResults({
      ...finalMetrics,
      rank: playerRank,
      totalRacers: racers.length,
      won: playerRank === 1,
    });
    setPhase('RESULT');

    if (getCurrentUser()) {
      api
        .recordPractice({
          passageId: passage.id,
          language,
          rawWpm: Math.round(finalMetrics.rawWpm),
          netWpm: Math.round(finalMetrics.netWpm),
          accuracy: finalMetrics.accuracy,
          elapsedSeconds: timeSec,
        })
        .catch(() => {});
    }

    if (playerRank === 1) {
      confetti({
        particleCount: 140,
        spread: 80,
        origin: { y: 0.6 },
      });
    }
  };

  // =========================================================================
  // PHASE 2: DISTRACTION-FREE MAIN PRACTICE BOARD (CAR SCREEN + TYPING ONLY)
  // =========================================================================
  if (phase === 'ARENA') {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col justify-between p-3 sm:p-5 overflow-y-auto">
        <div className="mx-auto w-full max-w-6xl flex-1 flex flex-col justify-center space-y-4">
          {/* Minimal Top Exit Button Only */}
          <div className="flex items-center justify-end">
            {countdown !== null && (
              <div className="mr-auto font-mono text-2xl sm:text-3xl font-black text-accent animate-pulse">
                STARTING IN {countdown}...
              </div>
            )}
            <button
              onClick={resetToSetup}
              className="flex items-center space-x-1.5 rounded-xl border border-white/15 bg-surface px-4 py-2 text-xs font-bold text-text-muted hover:text-danger hover:border-danger/40 transition-all"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Exit to Setup</span>
            </button>
          </div>

          {/* 1. Car Screen ONLY (no extra toolbars, headers, minimaps, or stats) */}
          <ThreeArena
            racers={racers}
            trackLength={Math.max(240, Math.min(450, targetWordCount * 2.5))}
            raceStarted={raceStarted}
            countdown={countdown}
            trackTheme={trackTheme}
            cameraMode={cameraMode}
            minimalMode={true}
          />

          {/* 2. Typing Board & What Player Types ONLY */}
          <TypingEngine
            passage={passage}
            raceStarted={raceStarted}
            minimalMode={true}
            onProgress={handleTypingProgress}
            onComplete={handleTypingComplete}
          />
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 3: PRACTICE FINISH RESULT PAGE
  // =========================================================================
  if (phase === 'RESULT' && results) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="glass-panel action-stripe-top rounded-3xl border border-primary/40 bg-surface-dark/95 p-6 sm:p-10 text-center shadow-2xl space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/20 text-primary">
            <Trophy className="h-8 w-8 text-warning" />
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-text">
              {results.won
                ? `🏆 1ST PLACE CHAMPION! (Beat ${results.totalRacers - 1} Racers)`
                : `FINISHED RANK #${results.rank} OF ${results.totalRacers}`}
            </h1>
            <p className="mt-1 text-xs text-text-muted font-mono">
              {passage.title} • Completed in {results.durationSeconds}s
            </p>
          </div>

          {/* Score & Performance Breakdown */}
          <div className="mx-auto grid max-w-2xl grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-primary/20 bg-surface p-4">
              <div className="font-mono text-3xl font-black text-accent">{results.netWpm}</div>
              <div className="text-[11px] uppercase font-bold text-text-muted mt-1">Net WPM</div>
            </div>
            <div className="rounded-2xl border border-emerald-500/20 bg-surface p-4">
              <div className="font-mono text-3xl font-black text-emerald-400">{results.accuracy}%</div>
              <div className="text-[11px] uppercase font-bold text-text-muted mt-1">Accuracy</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-surface p-4">
              <div className="font-mono text-3xl font-black text-text">
                #{results.rank} <span className="text-sm text-text-muted">/ {results.totalRacers}</span>
              </div>
              <div className="text-[11px] uppercase font-bold text-text-muted mt-1">Rank</div>
            </div>
            <div className="rounded-2xl border border-secondary/20 bg-surface p-4">
              <div className="font-mono text-3xl font-black text-secondary">
                +{Math.round(results.netWpm * 1.5 + (results.won ? 150 : 30))}
              </div>
              <div className="text-[11px] uppercase font-bold text-text-muted mt-1">XP Gained</div>
            </div>
          </div>

          {/* Finish Line Arrivals Ranking */}
          <div className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-surface/60 p-4 text-left space-y-3">
            <div className="flex items-center justify-between text-xs font-mono font-bold text-text-muted uppercase">
              <span className="flex items-center space-x-2">
                <Flag className="h-3.5 w-3.5 text-emerald-400" />
                <span>Practice Rankings</span>
              </span>
              <span>{finishers.length} / {racers.length} Finished</span>
            </div>

            <div className="space-y-1.5 font-mono text-xs max-h-60 overflow-y-auto">
              {[...racers]
                .sort((a, b) => (a.rankPosition || 999) - (b.rankPosition || 999))
                .slice(0, 10)
                .map((r) => {
                  const fin = finishers.find((f) => f.userId === r.userId);
                  return (
                    <div
                      key={r.userId}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                        r.isCurrentPlayer
                          ? 'bg-primary/20 text-white font-bold border-primary/40'
                          : 'bg-surface-dark/70 border-white/5 text-text-muted'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <span className="text-accent font-bold">#{fin?.rank || r.rankPosition}</span>
                        <span>{r.username}</span>
                      </div>
                      <span>
                        {fin ? `${fin.wpm} WPM • ${fin.finishTimeSeconds}s` : `${Math.round(r.progressPercent)}%`}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              onClick={resetToSetup}
              className="flex items-center space-x-2 rounded-xl border border-white/15 bg-surface px-6 py-3 text-xs font-bold text-text hover:bg-surface-light transition"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Practice Room</span>
            </button>
            <button
              onClick={startRaceCountdown}
              className="flex items-center space-x-2 rounded-xl bg-gradient-to-r from-primary to-accent px-6 py-3 text-xs font-bold text-white shadow-lg shadow-primary/25 hover:opacity-90 transition"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Race Again</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 1: ORGANIZED PRACTICE ROOM DETAILS SETUP SCREEN (BEFORE GAME STARTS)
  // =========================================================================
  const selectedCarObj = VEHICLE_CLASSES.find((c) => c.id === playerCar) || VEHICLE_CLASSES[0];
  const trackMeta: { id: TrackTheme; name: string; desc: string; dot: string }[] = [
    { id: 'neon_city', name: 'Neon City', desc: 'Night metropolis circuit', dot: 'bg-cyan-400' },
    { id: 'cyber_highway', name: 'Cyber Highway', desc: 'Expressway high-speed deck', dot: 'bg-blue-500' },
    { id: 'desert_dunes', name: 'Desert Dunes', desc: 'Warm dusk canyon run', dot: 'bg-amber-400' },
    { id: 'mountain_peak', name: 'Mountain Peak', desc: 'High-altitude alpine ridge', dot: 'bg-emerald-400' },
  ];
  const activeTrackName = trackMeta.find((t) => t.id === trackTheme)?.name || 'Neon City';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Header Strip */}
      <div className="glass-panel action-stripe-top rounded-3xl border border-white/10 bg-gradient-to-r from-surface via-surface-dark to-background p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-2 rounded-full bg-accent/10 border border-accent/30 px-3 py-1 text-[11px] font-mono font-bold text-accent">
              <Sliders className="h-3.5 w-3.5" />
              <span>STEP 1 • PRE-RACE SETUP</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-text flex items-center space-x-2.5">
              <Zap className="h-6 w-6 text-accent" />
              <span>Practice Room Configurator</span>
            </h1>
            <p className="text-xs text-text-muted max-w-2xl">
              Customize every detail before entering the distraction-free 3D racing arena. During the race, only your cars and typing board will remain on screen.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span className="rounded-xl border border-white/10 bg-surface-dark px-3 py-1.5 text-text-muted">
              Lang: <strong className="text-text">{language}</strong>
            </span>
            <span className="rounded-xl border border-white/10 bg-surface-dark px-3 py-1.5 text-text-muted">
              Mode: <strong className="text-amber-400">{difficulty === 'ADVANCED' ? 'HARD' : difficulty}</strong>
            </span>
            <span className="rounded-xl border border-white/10 bg-surface-dark px-3 py-1.5 text-text-muted">
              {isCustomPassage ? 'Custom' : 'Length'}: <strong className="text-accent">{targetWordCount}w</strong>
            </span>
            <span className="rounded-xl border border-white/10 bg-surface-dark px-3 py-1.5 text-text-muted">
              Grid: <strong className="text-emerald-400">{gridSize} Cars</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Organized Setup Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* LEFT COLUMN (2 cols): Numbered Configuration Modules */}
        <div className="lg:col-span-2 space-y-6">
          {/* SECTION 01: TYPING LANGUAGE, DIFFICULTY & PASSAGE */}
          <div className="glass-panel rounded-2xl border border-white/10 bg-surface/90 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center space-x-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/20 font-mono text-xs font-black text-primary">
                  01
                </span>
                <h2 className="font-display text-base font-bold text-text">Typing Language & Passage</h2>
              </div>
              <Globe className="h-4 w-4 text-accent" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Language Switcher */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-mono block">
                  Script / Language
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { code: 'EN' as const, label: 'English', sub: 'Standard QWERTY' },
                    { code: 'BN' as const, label: 'বাঙলা (BN)', sub: 'Unicode & Avro/Bijoy' },
                  ].map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setLanguage(item.code);
                        if (!isCustomPassage) {
                          loadPassage(item.code, difficulty, targetWordCount);
                        }
                      }}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        language === item.code
                          ? 'border-primary bg-primary/15 shadow-sm shadow-primary/20'
                          : 'border-white/10 bg-surface-dark/70 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold ${language === item.code ? 'text-text' : 'text-text-muted'}`}>
                          {item.label}
                        </span>
                        {language === item.code && <Check className="h-3.5 w-3.5 text-primary" />}
                      </div>
                      <div className="text-[10px] font-mono text-text-dim mt-0.5">{item.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Pills (controls both Passage complexity & AI Bot speed) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-mono block">
                    Difficulty & AI Bot Speed
                  </label>
                  <span className="text-[10px] font-mono text-accent">
                    {difficulty === 'EASY' ? '22–38 WPM' : difficulty === 'MEDIUM' ? '46–68 WPM' : '74–106 WPM'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'EASY', label: 'Easy', color: 'text-emerald-400 border-emerald-500/50 bg-emerald-500/15' },
                    { id: 'MEDIUM', label: 'Medium', color: 'text-accent border-accent/50 bg-accent/15' },
                    { id: 'ADVANCED', label: 'Hard', color: 'text-amber-400 border-amber-500/50 bg-amber-500/15' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setDifficulty(d.id);
                        if (!isCustomPassage) {
                          loadPassage(language, d.id, targetWordCount);
                        }
                      }}
                      className={`rounded-xl border py-3 px-2 text-xs font-bold transition-all ${
                        difficulty === d.id
                          ? d.color
                          : 'border-white/10 bg-surface-dark/70 text-text-muted hover:text-text'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Word Count & Custom Text Mode */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-text-muted uppercase tracking-wider flex items-center space-x-1.5">
                  <FileText className="h-3.5 w-3.5 text-accent" />
                  <span>Passage Word Count or Custom Text</span>
                </span>
                <span className="font-mono text-emerald-400 font-bold">
                  {isCustomPassage ? `Custom: ${targetWordCount} Words` : `Target: ${targetWordCount} Words`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[25, 50, 100, 200, 300].map((words) => (
                  <button
                    key={words}
                    type="button"
                    onClick={() => {
                      setTargetWordCount(words);
                      setShowCustomWords(false);
                      loadPassage(language, difficulty, words);
                    }}
                    className={`flex-1 min-w-[54px] py-2 rounded-xl text-xs font-mono font-bold transition border ${
                      targetWordCount === words && !showCustomWords && !isCustomPassage
                        ? 'bg-accent/20 border-accent text-accent'
                        : 'bg-surface-dark border-white/10 text-text-muted hover:text-text'
                    }`}
                  >
                    {words}w
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowCustomWords(!showCustomWords)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                    showCustomWords || isCustomPassage
                      ? 'bg-accent/20 border-accent text-accent'
                      : 'bg-surface-dark border-white/10 text-text-muted hover:text-text'
                  }`}
                >
                  Custom Text
                </button>
              </div>

              {showCustomWords && (
                <div className="rounded-xl border border-accent/30 bg-surface-dark/95 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-accent">
                      Paste or Type Your Own Words
                    </span>
                    <span className="font-mono text-text-muted">
                      {customPassageText.trim() ? customPassageText.trim().split(/\s+/).filter(Boolean).length : 0} words
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={customPassageText}
                    onChange={(e) => setCustomPassageText(e.target.value)}
                    placeholder="Paste any paragraph, code snippet, Bangla/English text, or type your own words here (minimum 3 words)..."
                    className="w-full rounded-xl border border-white/10 bg-surface px-3.5 py-2.5 text-xs font-mono text-text placeholder:text-text-dim focus:border-accent focus:outline-none"
                  />
                  {customNotice && (
                    <div className="text-[11px] font-mono text-emerald-400 font-semibold">{customNotice}</div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={applyCustomPassage}
                        className="px-4 py-2 rounded-xl bg-accent text-black text-xs font-black uppercase tracking-wider hover:opacity-90 transition"
                      >
                        Apply Custom Text
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomPassageText('');
                          setCustomNotice(null);
                          setIsCustomPassage(false);
                        }}
                        className="px-3 py-2 rounded-xl border border-white/10 bg-surface text-xs font-semibold text-text-muted hover:text-text"
                      >
                        Clear
                      </button>
                    </div>
                    <span className="text-[10px] font-mono text-text-dim">
                      Race will run directly on the exact words you apply above.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Integrated Passage Preview */}
            <div className="rounded-xl border border-white/10 bg-surface-dark/90 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-accent font-mono">{passage.title}</span>
                {!isCustomPassage && (
                  <button
                    type="button"
                    disabled={isLoadingPassage}
                    onClick={() => loadPassage(language, difficulty, targetWordCount)}
                    className="flex items-center space-x-1.5 rounded-lg border border-white/10 bg-surface px-3 py-1.5 text-xs font-bold text-text hover:border-accent/40 hover:text-accent transition"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 text-accent ${isLoadingPassage ? 'animate-spin' : ''}`} />
                    <span>Shuffle Passage</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-text-muted font-mono leading-relaxed line-clamp-3">{passage.content}</p>
            </div>
          </div>

          {/* SECTION 02: GRID SIZE (MAX 10), STARTING SLOT & TRACK ENVIRONMENT */}
          <div className="glass-panel rounded-2xl border border-white/10 bg-surface/90 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center space-x-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-accent/20 font-mono text-xs font-black text-accent">
                  02
                </span>
                <h2 className="font-display text-base font-bold text-text">Grid Opponents & 3D Track (Max 10)</h2>
              </div>
              <Compass className="h-4 w-4 text-primary" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Total Grid Cars (Strictly max 10) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-text-muted uppercase tracking-wider">Cars on Track</span>
                  <span className="font-mono text-accent font-bold">{gridSize} / 10 Max</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[2, 4, 6, 8, 10].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        setGridSize(count);
                        setShowCustomGrid(false);
                        if (playerStartingSlot > count) setPlayerStartingSlot(count);
                      }}
                      className={`flex-1 min-w-[40px] py-2 rounded-xl text-xs font-mono font-bold transition border ${
                        gridSize === count && !showCustomGrid
                          ? 'bg-primary border-primary text-white'
                          : 'bg-surface-dark border-white/10 text-text-muted hover:text-text'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowCustomGrid(!showCustomGrid)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                      showCustomGrid
                        ? 'bg-primary/20 border-primary text-primary'
                        : 'bg-surface-dark border-white/10 text-text-muted hover:text-text'
                    }`}
                  >
                    #
                  </button>
                </div>

                {showCustomGrid && (
                  <div className="flex items-center space-x-2 pt-1">
                    <input
                      type="number"
                      min="2"
                      max="10"
                      value={customGridInput}
                      onChange={(e) => setCustomGridInput(e.target.value)}
                      className="w-24 rounded-xl bg-surface-dark border border-white/10 px-3 py-1.5 text-xs font-mono text-text"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const parsed = parseInt(customGridInput, 10);
                        if (parsed >= 2 && parsed <= 10) {
                          setGridSize(parsed);
                          if (playerStartingSlot > parsed) setPlayerStartingSlot(parsed);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold"
                    >
                      Set (2–10)
                    </button>
                  </div>
                )}
              </div>

              {/* Starting Grid Slot */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-text-muted uppercase tracking-wider">Starting Slot</span>
                  <span className="font-mono text-emerald-400 font-bold">Lane #{playerStartingSlot}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: 'Pole #1', slot: 1 },
                    { label: `Mid #${Math.max(1, Math.ceil(gridSize / 2))}`, slot: Math.max(1, Math.ceil(gridSize / 2)) },
                    { label: `Row #${Math.min(5, gridSize)}`, slot: Math.min(5, gridSize) },
                    { label: `Back #${gridSize}`, slot: gridSize },
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPlayerStartingSlot(item.slot)}
                      className={`py-2 rounded-xl text-[11px] font-mono font-bold transition border ${
                        playerStartingSlot === item.slot
                          ? 'bg-accent/20 border-accent text-accent'
                          : 'bg-surface-dark border-white/10 text-text-muted hover:text-text'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Track Theme Cards */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-bold text-text-muted uppercase tracking-wider block">
                3D Track Environment
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {trackMeta.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setTrackTheme(theme.id)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      trackTheme === theme.id
                        ? 'border-accent bg-accent/10 shadow-sm shadow-accent/20'
                        : 'border-white/10 bg-surface-dark/70 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${theme.dot}`} />
                      <span className={`text-xs font-bold ${trackTheme === theme.id ? 'text-text' : 'text-text-muted'}`}>
                        {theme.name}
                      </span>
                    </div>
                    <div className="text-[10px] text-text-dim mt-1">{theme.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Camera Perspective */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs font-mono font-bold text-text-muted uppercase tracking-wider flex items-center space-x-1.5">
                <Camera className="h-3.5 w-3.5 text-primary" />
                <span>Camera Perspective</span>
              </span>
              <div className="flex rounded-xl border border-white/10 bg-surface-dark p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setCameraMode('chase')}
                  className={`rounded-lg px-4 py-1.5 transition ${
                    cameraMode === 'chase' ? 'bg-primary text-white font-bold' : 'text-text-muted hover:text-text'
                  }`}
                >
                  Chase Camera
                </button>
                <button
                  type="button"
                  onClick={() => setCameraMode('hood')}
                  className={`rounded-lg px-4 py-1.5 transition ${
                    cameraMode === 'hood' ? 'bg-primary text-white font-bold' : 'text-text-muted hover:text-text'
                  }`}
                >
                  Hood Camera
                </button>
              </div>
            </div>
          </div>

          {/* SECTION 03: VEHICLE SELECTION */}
          <div className="glass-panel rounded-2xl border border-white/10 bg-surface/90 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center space-x-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 font-mono text-xs font-black text-emerald-400">
                  03
                </span>
                <h2 className="font-display text-base font-bold text-text">Select Your Hypercar</h2>
              </div>
              <Car className="h-4 w-4 text-emerald-400" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {VEHICLE_CLASSES.map((car) => {
                const isSelected = playerCar === car.id;
                return (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => setPlayerCar(car.id)}
                    className={`rounded-xl border p-3 text-left transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-primary bg-primary/15 shadow-sm shadow-primary/20'
                        : 'border-white/10 bg-surface-dark/70 hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className={`text-xs font-bold ${isSelected ? 'text-text' : 'text-text-muted'}`}>
                        {car.name}
                      </div>
                      <div className="text-[10px] font-mono text-text-dim">Spec Normalized</div>
                    </div>
                    {isSelected && (
                      <span className="rounded bg-primary/25 px-1.5 py-0.5 text-[9px] font-mono font-bold text-primary">
                        READY
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (Sticky): MISSION BRIEF & LAUNCH CTA */}
        <div className="lg:sticky lg:top-24 space-y-4">
          <div className="glass-panel action-stripe-top rounded-3xl border border-primary/30 bg-surface/95 p-6 shadow-2xl space-y-5">
            <div className="border-b border-white/10 pb-4">
              <div className="flex items-center space-x-2 text-xs font-mono font-bold text-accent uppercase tracking-wider">
                <Gauge className="h-4 w-4" />
                <span>Pre-Race Mission Brief</span>
              </div>
              <h3 className="font-display text-xl font-black text-text mt-1">Ready for Launch</h3>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-text-muted">Driver</span>
                <span className="font-bold text-text">{playerName}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-text-muted">Hypercar</span>
                <span className="font-bold text-primary">{selectedCarObj.name}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-text-muted">Language</span>
                <span className="font-bold text-text">{language === 'BN' ? 'বাঙলা (BN)' : 'English (EN)'}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-text-muted">Difficulty & Bots</span>
                <span className="font-bold text-accent">{difficulty === 'ADVANCED' ? 'HARD' : difficulty}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-text-muted">Passage Mode</span>
                <span className="font-bold text-emerald-400">
                  {isCustomPassage ? `Custom (${targetWordCount} Words)` : `${targetWordCount} Words`}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-text-muted">Race Grid</span>
                <span className="font-bold text-text">{gridSize} Cars (Lane #{playerStartingSlot})</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-text-muted">Environment</span>
                <span className="font-bold text-text">{activeTrackName} ({cameraMode})</span>
              </div>
            </div>

            <div className="rounded-xl border border-accent/25 bg-accent/10 p-3 text-[11px] text-text-muted flex items-start space-x-2">
              <Sparkles className="h-4 w-4 text-accent shrink-0 mt-0.5" />
              <span>
                Zero distractions once you start: only the 3D racing screen and typing board will appear.
              </span>
            </div>

            <button
              type="button"
              onClick={startRaceCountdown}
              className="w-full flex items-center justify-center space-x-2.5 rounded-2xl bg-gradient-to-r from-primary to-accent px-6 py-4 text-sm font-black uppercase tracking-wider text-white shadow-xl shadow-primary/30 hover:opacity-95 transition"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start Practice Race</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
