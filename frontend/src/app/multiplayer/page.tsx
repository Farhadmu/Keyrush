'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, getCurrentUser, getAuthToken, isTokenExpiringSoon, refreshAccessToken, clearAuthSession, UserSession } from '../../lib/api';
import { checkGamingAccess } from '../../lib/roleGuard';
import { getRacingSocket, reconnectRacingSocket } from '../../lib/socket';
import ThreeArena from '../../game/three/ThreeArena';
import { TrackTheme, CameraMode, TRACK_THEMES } from '../../game/three/TrackCatalog';
import { TrackEnvironmentSelector, CameraAngleSelector } from '../../components/RaceSetupSelectors';
import { RacerVisualState } from '../../game/RacingCanvas';
import TypingEngine from '../../features/typing/TypingEngine';
import {
  Users,
  Plus,
  Flame,
  CheckCircle,
  Copy,
  Check,
  Search,
  Send,
  LogOut,
  ArrowRight,
  RefreshCw,
  Sliders,
  Car,
  Lock,
  Globe,
  Sparkles,
  FileText,
  Compass,
  Share2,
  Trash2,
  Clock,
  Shield,
  Trophy,
  Flag,
} from 'lucide-react';

const VEHICLE_CLASSES = [
  { id: 'car_cyber_phantom', name: 'Land Cruiser Prado' },
  { id: 'car_solaris_drift', name: 'GMC Hummer EV' },
  { id: 'car_apex_valkyrie', name: 'Venom Lime RS' },
  { id: 'car_titan_apex', name: 'Land Rover Defender' },
  { id: 'car_crimson_fury', name: 'Aurum Teardrop GT' },
  { id: 'car_neon_viper', name: 'Cerulean Apex X' },
  { id: 'car_bmw_i7', name: 'BMW i7 M70' },
];

function MultiplayerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomQuota, setRoomQuota] = useState<{
    maxRooms: number;
    usedInWindow: number;
    remaining: number;
    windowHours: number;
    nextAvailableAt: string | null;
  }>({ maxRooms: 2, usedInWindow: 0, remaining: 2, windowHours: 15, nextAvailableAt: null });
  const [deletingRoomId, setDeletingRoomId] = useState<string | null>(null);
  const [leavingRoomId, setLeavingRoomId] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<any | null>(null);
  const [phase, setPhase] = useState<'BROWSER' | 'LOBBY' | 'COUNTDOWN' | 'ARENA'>('BROWSER');
  const [isReady, setIsReady] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [raceStarted, setRaceStarted] = useState(false);
  const [myFinishedSummary, setMyFinishedSummary] = useState<any | null>(null);
  const [liveFinishers, setLiveFinishers] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [racers, setRacers] = useState<RacerVisualState[]>([]);
  const [selectedCar, setSelectedCar] = useState<string>('car_cyber_phantom');
  const [garageCustomizations, setGarageCustomizations] = useState<Record<string, any>>({});

  // Join by Room Code input
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Create Room Modal (Pre-game Contest Details)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomCapacity, setNewRoomCapacity] = useState(7);
  const [newRoomLanguage, setNewRoomLanguage] = useState('EN');
  const [newRoomDifficulty, setNewRoomDifficulty] = useState('MEDIUM');
  const [newRoomWordCount, setNewRoomWordCount] = useState(50);
  const [newRoomTrackTheme, setNewRoomTrackTheme] = useState<TrackTheme>('mountain_peak');
  const [newRoomPrivate, setNewRoomPrivate] = useState(false);
  const [newRoomCustomText, setNewRoomCustomText] = useState('');
  const [useCreateCustomText, setUseCreateCustomText] = useState(false);

  // Host Lobby Settings Edit State
  const [lobbyName, setLobbyName] = useState('');
  const [lobbyMaxPlayers, setLobbyMaxPlayers] = useState(7);
  const [lobbyLanguage, setLobbyLanguage] = useState('EN');
  const [lobbyDifficulty, setLobbyDifficulty] = useState('MEDIUM');
  const [lobbyWordCount, setLobbyWordCount] = useState(50);
  const [lobbyTrackTheme, setLobbyTrackTheme] = useState<TrackTheme>('mountain_peak');
  const [cameraMode, setCameraMode] = useState<CameraMode>('elevated');
  const [lobbyPrivate, setLobbyPrivate] = useState(false);
  const [lobbyCustomText, setLobbyCustomText] = useState('');
  const [useLobbyCustomText, setUseLobbyCustomText] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Live Online Players Search & Invite State
  const [playerSearchQuery, setPlayerSearchQuery] = useState('');
  const [onlinePlayers, setOnlinePlayers] = useState<any[]>([]);
  const [invitedUserIds, setInvitedUserIds] = useState<Record<string, boolean>>({});
  const [searchingPlayers, setSearchingPlayers] = useState(false);

  const seqRef = useRef(1);
  const authRetryRef = useRef(false);
  const currentUserRef = useRef<UserSession | null>(null);
  const activeRoomRef = useRef<any | null>(null);
  activeRoomRef.current = activeRoom;

  useEffect(() => {
    const access = checkGamingAccess();
    if (!access.allowed && access.redirectUrl) {
      window.location.href = access.redirectUrl;
      return;
    }

    const user = getCurrentUser();
    setCurrentUser(user);
    currentUserRef.current = user;

    let cancelled = false;

    const initMultiplayerSession = async () => {
      if (!user) return;

      if (isTokenExpiringSoon(getAuthToken())) {
        const refreshed = await refreshAccessToken();
        if (cancelled) return;
        if (!refreshed) {
          clearAuthSession();
          setCurrentUser(null);
          currentUserRef.current = null;
          router.replace('/login?expired=1');
          return;
        }
      }

      loadRooms();

      api
        .getMyGarage()
        .then((g) => {
          if (cancelled) return;
          if (g?.customizations) setGarageCustomizations(g.customizations);
          if (g?.selectedCarId && VEHICLE_CLASSES.some((c) => c.id === g.selectedCarId)) {
            setSelectedCar(g.selectedCarId);
          }
        })
        .catch(() => {});

      const socket = reconnectRacingSocket();
      registerSocketListeners(socket, user);
      socket.connect();

      const joinTarget = searchParams.get('join') || searchParams.get('roomId');
      if (joinTarget) {
        const cleanCode = joinTarget.trim().toUpperCase();
        setTimeout(() => {
          joinRoom(cleanCode);
        }, 250);
      }
    };

    initMultiplayerSession();

    return () => {
      cancelled = true;
      const socket = getRacingSocket();
      socket.off('race:joined');
      socket.off('room:updated');
      socket.off('race:playerJoined');
      socket.off('race:playerLeft');
      socket.off('race:readyUpdate');
      socket.off('race:countdown');
      socket.off('race:countdownAborted');
      socket.off('race:started');
      socket.off('race:progress');
      socket.off('race:playerFinished');
      socket.off('race:ended');
      socket.off('race:exitedToRoom');
      socket.off('race:returnedToRoom');
      socket.off('race:playerExitedToLobby');
      socket.off('players:searchResults');
      socket.off('room:inviteSent');
      socket.off('room:deleted');
      socket.off('race:left');
      socket.off('race:error');
    };
  }, []);

  const syncLobbyFields = (data: any, user: UserSession) => {
    setActiveRoom(data);
    setLobbyName(data.name || '');
    setLobbyMaxPlayers(data.maxPlayers || 7);
    setLobbyLanguage(data.language || 'EN');
    setLobbyDifficulty(data.difficulty || 'MEDIUM');
    setLobbyWordCount(data.wordCount || data.passage?.wordCount || 50);
    setLobbyTrackTheme((data.trackTheme as TrackTheme) || 'neon_city');
    setLobbyPrivate(!!data.isPrivate);

    const me = (data.participants || []).find((p: any) => p.userId === user.id);
    setIsReady(!!me?.isReady);

    const visualList: RacerVisualState[] = (data.participants || []).map((p: any, idx: number) => ({
      userId: p.userId,
      username: p.username,
      carId: p.carId || 'car_cyber_phantom',
      progressPercent: 0,
      speed: 0,
      nitroActive: false,
      rankPosition: idx + 1,
      finished: false,
      isCurrentPlayer: p.userId === user.id,
    }));
    setRacers(visualList);
  };

  const registerSocketListeners = (socket: any, user: UserSession) => {
    socket.off('race:joined');
    socket.off('room:updated');
    socket.off('race:playerJoined');
    socket.off('race:playerLeft');
    socket.off('race:readyUpdate');
    socket.off('race:countdown');
    socket.off('race:countdownAborted');
    socket.off('race:started');
    socket.off('race:progress');
    socket.off('race:playerFinished');
    socket.off('race:ended');
    socket.off('race:exitedToRoom');
    socket.off('race:returnedToRoom');
    socket.off('race:playerExitedToLobby');
    socket.off('players:searchResults');
    socket.off('room:inviteSent');
    socket.off('room:deleted');
    socket.off('race:left');
    socket.off('race:error');

    socket.on('race:joined', (data: any) => {
      syncLobbyFields(data, user);
      setCountdown(null);
      setRaceStarted(false);
      setMyFinishedSummary(null);
      setLiveFinishers([]);
      setPhase('LOBBY');
      setErrorMsg(null);
      socket.emit('players:search', { query: '', roomId: data.roomId });
    });

    socket.on('room:updated', (data: any) => {
      syncLobbyFields(data, user);
      setSavingSettings(false);
      setStatusNotice('Room details updated!');
      setTimeout(() => setStatusNotice(null), 2500);
    });

    socket.on('race:playerJoined', (data: any) => {
      const p = data.participant;
      setActiveRoom((prev: any) => {
        if (!prev) return prev;
        const exists = prev.participants?.some((x: any) => x.userId === p.userId);
        const participants = exists
          ? prev.participants.map((x: any) => (x.userId === p.userId ? p : x))
          : [...(prev.participants || []), p];
        return { ...prev, participants };
      });
      setRacers((prev) => {
        if (prev.some((r) => r.userId === p.userId)) return prev;
        return [
          ...prev,
          {
            userId: p.userId,
            username: p.username,
            carId: p.carId || 'car_cyber_phantom',
            progressPercent: 0,
            speed: 0,
            nitroActive: false,
            rankPosition: prev.length + 1,
            finished: false,
            isCurrentPlayer: p.userId === user.id,
          },
        ];
      });
    });

    socket.on('race:playerLeft', (data: any) => {
      setActiveRoom((prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          participants: (prev.participants || []).filter((p: any) => p.userId !== data.userId),
        };
      });
      setRacers((prev) => prev.filter((r) => r.userId !== data.userId));
    });

    socket.on('race:readyUpdate', (data: any) => {
      if (data.participants) {
        setActiveRoom((prev: any) => (prev ? { ...prev, participants: data.participants } : prev));
        setRacers((prev) =>
          prev.map((r) => {
            const updated = data.participants.find((p: any) => p.userId === r.userId);
            return updated ? { ...r, carId: updated.carId || r.carId } : r;
          }),
        );
      }
    });

    socket.on('race:countdown', (data: any) => {
      if (data.passage) {
        setActiveRoom((prev: any) => (prev ? { ...prev, passage: data.passage } : prev));
      }
      setCountdown(data.secondsRemaining);
      setPhase('COUNTDOWN');
    });

    socket.on('race:countdownAborted', (data: any) => {
      setCountdown(null);
      setRaceStarted(false);
      setPhase('LOBBY');
      setErrorMsg(data.message || 'Countdown aborted');
    });

    socket.on('race:started', () => {
      seqRef.current = 1;
      setCountdown(null);
      setRaceStarted(true);
      setMyFinishedSummary(null);
      setLiveFinishers([]);
      setPhase('ARENA');
      setRacers((prev) =>
        prev.map((r) => ({ ...r, progressPercent: 0, speed: 0, finished: false })),
      );
    });

    socket.on('race:progress', (data: any) => {
      setRacers((prev) =>
        prev.map((r) => {
          if (r.userId !== data.userId) return r;
          return {
            ...r,
            progressPercent: data.progressPercent,
            speed: data.speed,
            nitroActive: data.nitroActive,
            rankPosition: data.rankPosition,
            finished: data.finished,
          };
        }),
      );
    });

    // Stay on finish line screen as long as desired; show View Full Match Result CTA instead of auto-redirecting
    socket.on('race:playerFinished', (data: any) => {
      if (typeof window !== 'undefined' && data.roomId) {
        if (Array.isArray(data.standings)) {
          setLiveFinishers(data.standings.filter((s: any) => s.finished));
        }
        const meId = currentUserRef.current?.id;
        if (data.userId === meId) {
          sessionStorage.setItem(`keyrush_finish_${data.roomId}`, JSON.stringify(data));
          setMyFinishedSummary(data);
        }
      }
    });

    socket.on('race:ended', (data: any) => {
      if (Array.isArray(data?.podium)) {
        setLiveFinishers(data.podium);
      }
    });

    socket.on('race:exitedToRoom', (data: any) => {
      syncLobbyFields(data, user);
      setRaceStarted(false);
      setCountdown(null);
      setMyFinishedSummary(null);
      setLiveFinishers([]);
      setIsReady(false);
      setPhase('LOBBY');
      setStatusNotice('Exited race back to your Room Lobby.');
      setTimeout(() => setStatusNotice(null), 3000);
    });

    socket.on('race:returnedToRoom', (data: any) => {
      syncLobbyFields(data, user);
      setRaceStarted(false);
      setCountdown(null);
      setMyFinishedSummary(null);
      setLiveFinishers([]);
      setPhase('LOBBY');
    });

    socket.on('race:playerExitedToLobby', (data: any) => {
      setActiveRoom((prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          participants: (prev.participants || []).map((p: any) =>
            p.userId === data.userId ? { ...p, isReady: false, exitedRace: true } : p,
          ),
        };
      });
    });

    socket.on('players:searchResults', (data: any) => {
      setOnlinePlayers(data.players || []);
      setSearchingPlayers(false);
    });

    socket.on('room:inviteSent', (data: any) => {
      setInvitedUserIds((prev) => ({ ...prev, [data.targetUserId]: true }));
    });

    socket.on('race:left', () => {
      setActiveRoom(null);
      setRaceStarted(false);
      setCountdown(null);
      setPhase('BROWSER');
      loadRooms();
    });

    socket.on('room:deleted', (data: any) => {
      setActiveRoom(null);
      setRaceStarted(false);
      setCountdown(null);
      setPhase('BROWSER');
      setErrorMsg(data?.message || 'This room was permanently deleted by its creator.');
      loadRooms();
    });

    socket.on('race:error', async (err: any) => {
      setSavingSettings(false);
      if (err?.code === 'AUTH_FAILED' || err?.code === 'INVALID_TOKEN') {
        if (!authRetryRef.current) {
          authRetryRef.current = true;
          const newToken = await refreshAccessToken();
          if (newToken) {
            setErrorMsg(null);
            const freshSocket = reconnectRacingSocket();
            registerSocketListeners(freshSocket, user);
            freshSocket.connect();
            return;
          }
        }
        clearAuthSession();
        setCurrentUser(null);
        currentUserRef.current = null;
        router.replace('/login?expired=1');
        return;
      }
      setErrorMsg(err.message || 'Multiplayer error');
    });
  };

  const loadRooms = async () => {
    try {
      const [data, quota] = await Promise.all([
        api.getMyRooms(),
        api.getRoomQuota().catch(() => null),
      ]);
      setRooms(data || []);
      if (quota) setRoomQuota(quota);
    } catch {
      // ignore
    }
  };

  const formatWaitTime = (iso: string | null) => {
    if (!iso) return '';
    const diff = Math.max(0, new Date(iso).getTime() - Date.now());
    const h = Math.floor(diff / (60 * 60 * 1000));
    const m = Math.max(1, Math.ceil((diff % (60 * 60 * 1000)) / (60 * 1000)));
    return `${h}h ${m}m`;
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (typeof window !== 'undefined') {
      const confirmed = window.confirm(`Permanently delete room ${roomId} from database? All active participants will be removed.`);
      if (!confirmed) return;
    }
    setDeletingRoomId(roomId);
    setErrorMsg(null);
    try {
      await api.deleteRoom(roomId);
      if (activeRoom?.roomId === roomId) {
        setActiveRoom(null);
        setRaceStarted(false);
        setCountdown(null);
        setPhase('BROWSER');
      }
      setStatusNotice(`Room ${roomId} permanently deleted.`);
      setTimeout(() => setStatusNotice(null), 3000);
      await loadRooms();
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not delete room');
    } finally {
      setDeletingRoomId(null);
    }
  };

  const handleLeaveRoomById = async (roomId: string) => {
    setLeavingRoomId(roomId);
    setErrorMsg(null);
    try {
      const socket = getRacingSocket();
      if (socket.connected) {
        socket.emit('race:leave', { roomId });
      }
      await api.leaveRoomHttp(roomId);
      if (activeRoom?.roomId === roomId) {
        setActiveRoom(null);
        setRaceStarted(false);
        setCountdown(null);
        setPhase('BROWSER');
      }
      setStatusNotice(`Left room ${roomId}. You can now join another room.`);
      setTimeout(() => setStatusNotice(null), 3000);
      await loadRooms();
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not leave room');
    } finally {
      setLeavingRoomId(null);
    }
  };

  const joinRoom = (roomCode: string) => {
    if (!currentUserRef.current && !currentUser) return;
    const cleanCode = roomCode.trim().toUpperCase();
    if (!cleanCode) {
      setErrorMsg('Please enter a valid Room Code.');
      return;
    }
    setErrorMsg(null);
    const socket = getRacingSocket();
    if (!socket.connected) {
      socket.connect();
    }
    socket.emit('race:join', { roomId: cleanCode, carId: selectedCar });
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    joinRoom(joinCodeInput);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setErrorMsg(null);
    try {
      const res = await api.createRoom({
        name: newRoomName || `${currentUser.username}'s Contest`,
        maxPlayers: Math.max(3, Math.min(7, Number(newRoomCapacity) || 7)),
        language: newRoomLanguage,
        difficulty: newRoomDifficulty,
        wordCount: Math.max(15, Math.min(400, Number(newRoomWordCount) || 50)),
        trackTheme: newRoomTrackTheme,
        isPrivate: newRoomPrivate,
        customPassageContent: useCreateCustomText ? newRoomCustomText : undefined,
      });
      if (res.quota) setRoomQuota(res.quota);
      setShowCreateModal(false);
      setNewRoomCustomText('');
      setUseCreateCustomText(false);
      const alreadyJoinedOther = rooms.some((r) => r.isJoined && r.roomId !== res.roomId);
      await loadRooms();
      if (alreadyJoinedOther) {
        setStatusNotice(`Room ${res.roomId} created! Leave your currently joined room before entering ${res.roomId}.`);
      } else {
        joinRoom(res.roomId);
      }
    } catch (err: any) {
      setShowCreateModal(false);
      setErrorMsg(err.message || 'Could not create contest room');
      loadRooms();
    }
  };

  const handleUpdateLobbySettings = (regeneratePassage: boolean = false) => {
    if (!activeRoom) return;
    setSavingSettings(true);
    const socket = getRacingSocket();
    socket.emit('room:updateSettings', {
      roomId: activeRoom.roomId,
      name: lobbyName,
      maxPlayers: Math.max(3, Math.min(7, Number(lobbyMaxPlayers) || 7)),
      language: lobbyLanguage,
      difficulty: lobbyDifficulty,
      wordCount: Math.max(15, Math.min(400, Number(lobbyWordCount) || 50)),
      trackTheme: lobbyTrackTheme,
      isPrivate: lobbyPrivate,
      regeneratePassage,
      customPassageContent: useLobbyCustomText && !regeneratePassage ? lobbyCustomText : undefined,
    });
  };

  const handleSearchPlayers = async (q: string) => {
    setPlayerSearchQuery(q);
    setSearchingPlayers(true);
    const socket = getRacingSocket();
    if (socket.connected) {
      socket.emit('players:search', { query: q, roomId: activeRoom?.roomId });
    } else {
      try {
        const res = await api.searchOnlinePlayers(q, activeRoom?.roomId);
        setOnlinePlayers(res || []);
      } catch {
        setOnlinePlayers([]);
      } finally {
        setSearchingPlayers(false);
      }
    }
  };

  const handleInvitePlayer = (targetUserId: string) => {
    if (!activeRoom) return;
    const socket = getRacingSocket();
    socket.emit('room:invite', { roomId: activeRoom.roomId, targetUserId });
  };

  const handleCopyRoomCode = () => {
    if (!activeRoom || typeof window === 'undefined') return;
    navigator.clipboard.writeText(activeRoom.roomId);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleToggleReady = () => {
    if (!activeRoom) return;
    const socket = getRacingSocket();
    const nextReady = !isReady;
    setIsReady(nextReady);
    socket.emit('race:ready', {
      roomId: activeRoom.roomId,
      isReady: nextReady,
      carId: selectedCar,
    });
  };

  const handleExitToRoom = () => {
    if (!activeRoom) return;
    const socket = getRacingSocket();
    socket.emit('race:exitToRoom', { roomId: activeRoom.roomId });
  };

  const handleLeaveRoomCompletely = () => {
    if (!activeRoom) return;
    const socket = getRacingSocket();
    socket.emit('race:leave', { roomId: activeRoom.roomId });
    setActiveRoom(null);
    setPhase('BROWSER');
    loadRooms();
  };

  const handleTypingProgress = (data: any) => {
    if (!activeRoom || !raceStarted) return;
    const socket = getRacingSocket();
    socket.emit('race:typing', {
      roomId: activeRoom.roomId,
      textBuffer: data.textBuffer,
      sequenceNumber: seqRef.current++,
      clientTimestamp: Date.now(),
      typedIndex: data.typedIndex,
      errorCount: data.errorCount,
      rawInputCount: data.rawInputs,
    });
  };

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-primary/30 bg-surface/80 p-10 shadow-2xl backdrop-blur-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/20 text-primary">
            <Flame className="h-8 w-8 text-glow-blue" />
          </div>

          <h2 className="mt-6 font-display text-3xl font-extrabold text-text">
            Player Account Required
          </h2>
          <p className="mt-3 text-sm text-text-muted leading-relaxed">
            Sign in with your PLAYER account to create contest rooms (3–7 racers), search & invite online players, or join via Room Code.
          </p>

          <div className="mt-8 flex justify-center space-x-4">
            <Link
              href="/login"
              className="rounded-xl border border-white/10 bg-surface px-6 py-2.5 text-xs font-semibold text-text hover:bg-surface-light"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-gradient-to-r from-primary to-accent px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-primary/25 hover:opacity-90"
            >
              Create Player Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // DISTRACTION-FREE ARENA VIEW (COUNTDOWN OR ACTIVE RACE)
  // Shows ONLY: Top-right Exit-to-Room + 3D Car Screen + Typing Input & Board
  // ===========================================================================
  if (activeRoom && (phase === 'COUNTDOWN' || phase === 'ARENA')) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col justify-between p-3 sm:p-5 overflow-y-auto">
        <div className="mx-auto w-full max-w-6xl flex-1 flex flex-col justify-center space-y-4">
          <div className="flex items-center justify-end">
            {countdown !== null && (
              <div className="mr-auto font-mono text-2xl sm:text-3xl font-black text-accent animate-pulse">
                CONTEST STARTING IN {countdown}...
              </div>
            )}
            <button
              onClick={handleExitToRoom}
              className="flex items-center space-x-1.5 rounded-xl border border-white/15 bg-surface px-4 py-2 text-xs font-bold text-text-muted hover:text-warning hover:border-warning/40 transition-all"
              title="Exit race back to Room Lobby (stays in room)"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Exit to Room</span>
            </button>
          </div>

          {/* 1. Car Screen ONLY */}
          <ThreeArena
            racers={racers.map((r) =>
              r.isCurrentPlayer ? { ...r, customization: garageCustomizations[r.carId] } : r,
            )}
            raceStarted={raceStarted}
            countdown={countdown}
            trackTheme={(activeRoom.trackTheme as TrackTheme) || 'mountain_peak'}
            cameraMode={cameraMode}
            minimalMode={true}
          />

          {/* 2. Typing Board & What Player Types ONLY */}
          {activeRoom.passage && (
            <TypingEngine
              passage={activeRoom.passage}
              raceStarted={raceStarted}
              minimalMode={true}
              onProgress={handleTypingProgress}
            />
          )}

          {/* Finish Line Hold Dock: Wait on track as long as desired & click View Match Result when ready */}
          {myFinishedSummary && (
            <div className="hud-panel rounded-2xl border border-accent/50 bg-surface/95 p-4 sm:p-5 shadow-2xl space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center space-x-2 text-xs font-mono font-bold text-emerald-400 uppercase">
                    <Flag className="h-4 w-4" />
                    <span>
                      Finish Line Crossed &bull; Rank #{myFinishedSummary.rankPosition || 1}
                    </span>
                  </div>
                  <div className="font-display text-lg sm:text-xl font-black text-text">
                    {myFinishedSummary.netWpm ?? 0} WPM &bull; {myFinishedSummary.accuracy ?? 100}% Accuracy
                  </div>
                  <p className="text-[11px] font-mono text-text-muted">
                    Watch remaining racers cross the finish line above, or open your full contest scorecard.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      router.push(`/multiplayer/result?roomId=${encodeURIComponent(activeRoom.roomId)}`)
                    }
                    className="clip-esports bg-gradient-to-r from-primary to-accent px-6 py-3 text-xs sm:text-sm font-black uppercase tracking-wider text-white shadow-lg shadow-primary/30 hover:brightness-110 transition-all flex items-center space-x-2"
                  >
                    <Trophy className="h-4 w-4" />
                    <span>View Full Result</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExitToRoom}
                    className="clip-esports border border-white/15 bg-surface-light px-4 py-3 text-xs font-bold uppercase text-text hover:border-accent/50 transition"
                  >
                    Back to Room
                  </button>
                </div>
              </div>

              {liveFinishers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10 text-[11px] font-mono">
                  <span className="text-text-dim font-bold uppercase">Live Finishers:</span>
                  {liveFinishers.map((f: any, idx: number) => (
                    <span
                      key={f.userId || idx}
                      className={`px-2.5 py-1 rounded-lg border ${
                        f.userId === currentUser.id
                          ? 'bg-accent/20 border-accent text-accent font-bold'
                          : 'bg-surface-dark border-white/10 text-text-muted'
                      }`}
                    >
                      #{f.rankPosition || idx + 1} {f.username} ({f.netWpm ?? 0} WPM)
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // ORGANIZED ROOM LOBBY VIEW (PRE-GAME DETAILS, INVITES, ROOM CODE & READY CHECK)
  // ===========================================================================
  if (activeRoom && phase === 'LOBBY') {
    const isCreator = (activeRoom.creatorUserId || activeRoom.hostUserId) === currentUser.id;
    const isHost = activeRoom.hostUserId === currentUser.id || isCreator;
    const minNeeded = activeRoom.minPlayers || 3;
    const maxSeats = activeRoom.maxPlayers || 7;
    const participants = activeRoom.participants || [];
    const readyCount = participants.filter((p: any) => p.isReady).length;
    const raceInProgressOnServer = activeRoom.state === 'IN_PROGRESS';
    const emptySlotCount = Math.max(0, maxSeats - participants.length);
    const trackNames: Record<string, string> = Object.fromEntries(
      TRACK_THEMES.map((t) => [t.id, t.name]),
    );

    const handleCopyInviteLink = () => {
      if (typeof window === 'undefined') return;
      const url = `${window.location.origin}/multiplayer?join=${encodeURIComponent(activeRoom.roomId)}`;
      navigator.clipboard.writeText(url);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    };

    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Top Lobby Banner */}
        <div className="glass-panel action-stripe-top rounded-3xl border border-primary/30 bg-gradient-to-r from-surface via-surface-dark to-background p-6 shadow-2xl space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center space-x-2 rounded-xl bg-accent/15 border border-accent/30 px-3 py-1 font-mono text-xs font-black text-accent">
                  <span>CODE: {activeRoom.roomId}</span>
                </span>
                <button
                  onClick={handleCopyRoomCode}
                  className="inline-flex items-center space-x-1.5 rounded-xl border border-white/10 bg-surface-dark px-3 py-1 text-xs font-bold text-text hover:border-accent/50 transition"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-accent" />}
                  <span>{copiedCode ? 'Copied!' : 'Copy Code'}</span>
                </button>
                <button
                  onClick={handleCopyInviteLink}
                  className="inline-flex items-center space-x-1.5 rounded-xl border border-white/10 bg-surface-dark px-3 py-1 text-xs font-bold text-text-muted hover:text-white hover:border-primary/50 transition"
                >
                  <Share2 className="h-3.5 w-3.5 text-primary" />
                  <span>Copy Link</span>
                </button>
                <span
                  className={`inline-flex items-center space-x-1 rounded-xl px-2.5 py-1 text-[10px] font-mono font-bold border ${
                    activeRoom.isPrivate
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                      : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  }`}
                >
                  {activeRoom.isPrivate ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
                  <span>{activeRoom.isPrivate ? 'PRIVATE ROOM' : 'PUBLIC CONTEST'}</span>
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-black text-text">{activeRoom.name}</h1>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-text-muted">
                <span>
                  Grid: <strong className="text-text">{participants.length} / {maxSeats}</strong> Racers
                </span>
                <span>
                  Ready: <strong className="text-emerald-400">{readyCount} / {participants.length}</strong>
                </span>
                <span className={participants.length >= minNeeded ? 'text-emerald-400' : 'text-amber-400'}>
                  {participants.length >= minNeeded
                    ? `✓ Min ${minNeeded} Players Met`
                    : `Need ${minNeeded - participants.length} More Player(s)`}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {!raceInProgressOnServer ? (
                <button
                  onClick={handleToggleReady}
                  className={`flex items-center space-x-2 rounded-2xl px-7 py-3 text-xs font-black uppercase tracking-wider transition-all ${
                    isReady
                      ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-500/25'
                      : 'bg-gradient-to-r from-primary to-accent text-white shadow-xl shadow-primary/30 hover:opacity-95'
                  }`}
                >
                  <CheckCircle className="h-4 w-4" />
                  <span>{isReady ? 'READY ✓ (Waiting for Grid)' : 'MARK READY TO START'}</span>
                </button>
              ) : (
                <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs font-mono font-bold text-amber-300">
                  Race active — ready up once racers return!
                </div>
              )}

              <button
                onClick={handleLeaveRoomCompletely}
                className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-xs font-bold text-danger hover:bg-danger/20 transition"
              >
                Leave Room
              </button>

              {isCreator && (
                <button
                  onClick={() => handleDeleteRoom(activeRoom.roomId)}
                  disabled={deletingRoomId === activeRoom.roomId}
                  className="inline-flex items-center space-x-1.5 rounded-xl border border-danger/40 bg-danger px-4 py-3 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 transition"
                  title="Permanently delete this room from database"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{deletingRoomId === activeRoom.roomId ? 'Deleting...' : 'Delete Room'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-xs font-semibold text-danger">
            {errorMsg}
          </div>
        )}
        {statusNotice && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs font-semibold text-emerald-300">
            {statusNotice}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* LEFT 2 COLS: STEP 01 DETAILS + STEP 02 PARTICIPANTS GRID */}
          <div className="lg:col-span-2 space-y-6">
            {/* 01: PRE-GAME CONTEST DETAILS PANEL */}
            <div className="glass-panel rounded-2xl border border-white/10 bg-surface/90 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center space-x-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/20 font-mono text-xs font-black text-primary">
                    01
                  </span>
                  <h2 className="font-display text-base font-bold text-white">
                    Pre-Game Contest Configuration {isHost ? '(Host Controls)' : '(Read-Only Host Settings)'}
                  </h2>
                </div>
                {isHost && (
                  <button
                    onClick={() => handleUpdateLobbySettings(true)}
                    disabled={savingSettings || raceInProgressOnServer}
                    className="flex items-center space-x-1.5 rounded-lg border border-white/10 bg-surface-dark px-3 py-1.5 text-xs font-bold text-accent hover:border-accent/40 disabled:opacity-40 transition"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${savingSettings ? 'animate-spin' : ''}`} />
                    <span>Shuffle Passage</span>
                  </button>
                )}
              </div>

              {isHost ? (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-mono font-bold uppercase text-text-muted block mb-1.5">
                        Contest Title
                      </label>
                      <input
                        type="text"
                        disabled={raceInProgressOnServer}
                        value={lobbyName}
                        onChange={(e) => setLobbyName(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-surface-dark px-3.5 py-2.5 text-text focus:border-primary focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-mono font-bold uppercase text-text-muted block mb-1.5">
                        Max Racers Capacity (3–7)
                      </label>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[3, 4, 5, 6, 7].map((n) => (
                          <button
                            key={n}
                            type="button"
                            disabled={raceInProgressOnServer}
                            onClick={() => setLobbyMaxPlayers(n)}
                            className={`rounded-xl border py-2 font-mono font-bold transition ${
                              lobbyMaxPlayers === n
                                ? 'bg-primary border-primary text-white'
                                : 'bg-surface-dark border-white/10 text-text-muted hover:text-white'
                            } disabled:opacity-50`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[11px] font-mono font-bold uppercase text-text-muted block mb-1.5">
                        Script / Language
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: 'EN', label: 'EN' },
                          { id: 'BN', label: 'বাঙলা' },
                        ].map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            disabled={raceInProgressOnServer}
                            onClick={() => setLobbyLanguage(l.id)}
                            className={`rounded-xl border py-2 font-bold transition ${
                              lobbyLanguage === l.id
                                ? 'bg-accent/20 border-accent text-accent'
                                : 'bg-surface-dark border-white/10 text-text-muted hover:text-white'
                            }`}
                          >
                            {l.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-mono font-bold uppercase text-text-muted block mb-1.5">
                        Difficulty
                      </label>
                      <select
                        disabled={raceInProgressOnServer}
                        value={lobbyDifficulty}
                        onChange={(e) => setLobbyDifficulty(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-surface-dark px-3 py-2 text-text disabled:opacity-60"
                      >
                        <option value="EASY">Easy</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="ADVANCED">Hard</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-mono font-bold uppercase text-text-muted block mb-1.5">
                        Word Count (15–400)
                      </label>
                      <input
                        type="number"
                        min="15"
                        max="400"
                        disabled={raceInProgressOnServer}
                        value={lobbyWordCount}
                        onChange={(e) => setLobbyWordCount(Number(e.target.value))}
                        className="w-full rounded-xl border border-white/10 bg-surface-dark px-3 py-2 font-mono text-text disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <TrackEnvironmentSelector
                      value={lobbyTrackTheme}
                      onChange={setLobbyTrackTheme}
                      disabled={raceInProgressOnServer}
                      compact={true}
                    />

                    <CameraAngleSelector
                      value={cameraMode}
                      onChange={setCameraMode}
                      disabled={raceInProgressOnServer}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <label className="flex items-center space-x-2 text-xs text-text-muted cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={raceInProgressOnServer}
                          checked={lobbyPrivate}
                          onChange={(e) => setLobbyPrivate(e.target.checked)}
                          className="rounded border-white/20 bg-surface text-primary"
                        />
                        <span>Private Room Only</span>
                      </label>

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          disabled={raceInProgressOnServer}
                          onClick={() => setUseLobbyCustomText(!useLobbyCustomText)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            useLobbyCustomText
                              ? 'border-accent bg-accent/20 text-accent'
                              : 'border-white/10 bg-surface-dark text-text-muted hover:text-text'
                          }`}
                        >
                          Custom Text
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateLobbySettings(false)}
                          disabled={savingSettings || raceInProgressOnServer}
                          className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover transition disabled:opacity-40"
                        >
                          {savingSettings ? 'Saving...' : 'Save Settings'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {useLobbyCustomText && (
                    <div className="rounded-xl border border-accent/30 bg-surface-dark/90 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-accent font-bold">Paste or Type Custom Contest Text (min 3 words)</span>
                        <span className="text-text-muted">
                          {lobbyCustomText.trim() ? lobbyCustomText.trim().split(/\s+/).filter(Boolean).length : 0} words
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        disabled={raceInProgressOnServer}
                        value={lobbyCustomText}
                        onChange={(e) => setLobbyCustomText(e.target.value)}
                        placeholder="Paste or type your custom race words here, then click Save Settings..."
                        className="w-full rounded-xl border border-white/10 bg-surface px-3 py-2 text-xs font-mono text-text focus:border-accent focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                    <div className="rounded-xl border border-white/10 bg-surface-dark/80 p-3">
                      <span className="text-[10px] text-text-dim block">Language</span>
                      <strong className="text-white">{activeRoom.language || 'EN'}</strong>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-surface-dark/80 p-3">
                      <span className="text-[10px] text-text-dim block">Difficulty</span>
                      <strong className="text-accent">{activeRoom.difficulty || 'MEDIUM'}</strong>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-surface-dark/80 p-3">
                      <span className="text-[10px] text-text-dim block">Target Length</span>
                      <strong className="text-emerald-400">{activeRoom.wordCount || 50} Words</strong>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-surface-dark/80 p-3">
                      <span className="text-[10px] text-text-dim block">3D Track</span>
                      <strong className="text-white">{trackNames[activeRoom.trackTheme] || 'Alpine Mountain Pass'}</strong>
                    </div>
                  </div>
                  <CameraAngleSelector value={cameraMode} onChange={setCameraMode} />
                </div>
              )}

              {/* Your Hypercar Selection + Passage Preview */}
              <div className="border-t border-white/10 pt-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center space-x-2">
                    <Car className="h-4 w-4 text-primary" />
                    <span className="font-bold text-text">Your Equipped Hypercar:</span>
                  </div>
                  <select
                    value={selectedCar}
                    onChange={(e) => {
                      const newCar = e.target.value;
                      setSelectedCar(newCar);
                      if (isReady) {
                        const socket = getRacingSocket();
                        socket.emit('race:ready', {
                          roomId: activeRoom.roomId,
                          isReady: true,
                          carId: newCar,
                        });
                      }
                    }}
                    className="rounded-xl border border-white/10 bg-surface-dark px-3.5 py-2 text-xs font-semibold text-text focus:border-primary focus:outline-none"
                  >
                    {VEHICLE_CLASSES.map((car) => (
                      <option key={car.id} value={car.id}>{car.name}</option>
                    ))}
                  </select>
                </div>

                {activeRoom.passage && (
                  <div className="rounded-xl border border-white/10 bg-surface-dark/90 p-3.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-mono font-bold text-accent">
                      <span className="flex items-center space-x-1.5">
                        <FileText className="h-3.5 w-3.5" />
                        <span>Passage: {activeRoom.passage.title}</span>
                      </span>
                      <span className="text-[10px] text-emerald-400 uppercase">Distraction-Free Arena Ready</span>
                    </div>
                    <p className="text-text-muted font-mono line-clamp-2 leading-relaxed">{activeRoom.passage.content}</p>
                  </div>
                )}
              </div>
            </div>

            {/* 02: STARTING GRID ROSTER (3–7 RACERS) */}
            <div className="glass-panel rounded-2xl border border-white/10 bg-surface/90 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center space-x-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-accent/20 font-mono text-xs font-black text-accent">
                    02
                  </span>
                  <h2 className="font-display text-base font-bold text-white">
                    Contest Grid Slots ({participants.length} / {maxSeats})
                  </h2>
                </div>
                <span className="text-xs font-mono text-text-muted">Min {minNeeded} to race</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {participants.map((p: any) => (
                  <div
                    key={p.userId}
                    className={`flex items-center justify-between rounded-xl border p-3.5 ${
                      p.userId === currentUser.id
                        ? 'border-accent/50 bg-accent/10'
                        : 'border-white/10 bg-surface-dark/70'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/20 font-display text-sm font-black text-primary">
                        {(p.username || '?').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <span className="font-bold text-sm text-text">{p.username}</span>
                          {p.userId === activeRoom.hostUserId && (
                            <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[9px] font-mono font-bold text-primary">
                              HOST
                            </span>
                          )}
                          {p.userId === currentUser.id && (
                            <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[9px] font-mono font-bold text-accent">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-text-muted">
                          {VEHICLE_CLASSES.find((c) => c.id === p.carId)?.name || p.carId}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded-lg px-2.5 py-1 text-[10px] font-mono font-bold ${
                        p.isReady
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-white/5 text-text-muted border border-white/10'
                      }`}
                    >
                      {p.isReady ? 'READY ✓' : 'WAITING'}
                    </span>
                  </div>
                ))}

                {Array.from({ length: emptySlotCount }).map((_, idx) => (
                  <div
                    key={`empty_${idx}`}
                    className="flex items-center justify-between rounded-xl border border-dashed border-white/10 bg-surface-dark/30 p-3.5 text-xs text-text-dim font-mono"
                  >
                    <span>Empty Grid Slot #{participants.length + idx + 1}</span>
                    <span className="text-[10px]">Invite or share code</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COL: ONLINE PLAYER SEARCH & INVITE PANEL */}
          <div className="glass-panel rounded-2xl border border-white/10 bg-surface/90 p-5 sm:p-6 flex flex-col space-y-4">
            <div className="border-b border-white/10 pb-3">
              <div className="flex items-center space-x-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 font-mono text-xs font-black text-emerald-400">
                  03
                </span>
                <h2 className="font-display text-base font-bold text-white">Invite Online Players</h2>
              </div>
              <p className="text-[11px] text-text-muted mt-1">
                Search players currently online by username and send instant room invites.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-text-muted" />
                <input
                  type="text"
                  value={playerSearchQuery}
                  onChange={(e) => handleSearchPlayers(e.target.value)}
                  placeholder="Search online username..."
                  className="w-full rounded-xl border border-white/10 bg-surface-dark pl-9 pr-3 py-2 text-xs text-text focus:border-accent focus:outline-none"
                />
              </div>
              <button
                onClick={() => handleSearchPlayers(playerSearchQuery)}
                className="rounded-xl border border-white/10 bg-surface-dark p-2 text-text-muted hover:text-accent"
                title="Refresh online players"
              >
                <RefreshCw className={`h-4 w-4 ${searchingPlayers ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex-1 space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {onlinePlayers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 p-5 text-center text-xs text-text-muted space-y-2">
                  <div>No other online players matching &ldquo;{playerSearchQuery || 'all'}&rdquo;.</div>
                  <div className="text-[11px]">
                    Share code <strong className="text-accent font-mono">{activeRoom.roomId}</strong> directly!
                  </div>
                </div>
              ) : (
                onlinePlayers.map((op) => (
                  <div
                    key={op.userId}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-surface-dark/70 px-3 py-2.5"
                  >
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        <span className="text-xs font-bold text-text">{op.username}</span>
                      </div>
                      <div className="text-[10px] font-mono text-text-dim">{op.status}</div>
                    </div>

                    <button
                      onClick={() => handleInvitePlayer(op.userId)}
                      disabled={invitedUserIds[op.userId]}
                      className={`flex items-center space-x-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                        invitedUserIds[op.userId]
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-primary text-white hover:bg-primary-hover'
                      }`}
                    >
                      {invitedUserIds[op.userId] ? (
                        <>
                          <Check className="h-3 w-3" />
                          <span>Invited</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-3 w-3" />
                          <span>Invite</span>
                        </>
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-accent/25 bg-accent/10 p-3.5 flex items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-[10px] font-mono uppercase text-text-muted block">Share Room Code</span>
                <strong className="font-mono text-accent">{activeRoom.roomId}</strong>
              </div>
              <button
                onClick={handleCopyRoomCode}
                className="rounded-lg bg-accent px-3 py-1.5 text-[11px] font-black text-black hover:opacity-90"
              >
                {copiedCode ? 'Copied ✓' : 'Copy Code'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // PRIVATE MULTIPLAYER HUB: CREATE ROOM (2/15H) + DIRECT JOIN BY CODE
  // ===========================================================================
  const activeJoinedRoom = rooms.find((r) => r.isJoined);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-text flex flex-wrap items-center gap-2.5">
            <span>Multiplayer Contest Hub</span>
            <span className="rounded-full bg-accent/15 border border-accent/30 px-3 py-0.5 font-mono text-xs text-accent font-bold">
              3–7 Players
            </span>
            <span className="inline-flex items-center space-x-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-0.5 font-mono text-[11px] text-emerald-400 font-bold">
              <Shield className="h-3 w-3" />
              <span>Private Access Only</span>
            </span>
          </h1>
          <p className="text-xs text-text-muted mt-1">
            Running contests stay private. Create up to 2 rooms every 15 hours or paste a Room Code to join directly (1 active room per player).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center space-x-2 rounded-xl border border-white/10 bg-surface-dark px-3.5 py-2 text-xs font-mono">
            <Clock className="h-3.5 w-3.5 text-accent" />
            <span className="text-text-muted">
              15h Quota:{' '}
              <strong className={roomQuota.remaining > 0 ? 'text-emerald-400' : 'text-amber-400'}>
                {roomQuota.remaining} / {roomQuota.maxRooms} left
              </strong>
            </span>
            {roomQuota.remaining === 0 && roomQuota.nextAvailableAt && (
              <span className="text-amber-400">({formatWaitTime(roomQuota.nextAvailableAt)})</span>
            )}
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            disabled={roomQuota.remaining <= 0}
            className="flex items-center justify-center space-x-2 rounded-xl bg-gradient-to-r from-primary to-accent px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-primary/25 hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>
              {roomQuota.remaining > 0
                ? 'Create Contest Room (3–7 Players)'
                : `Wait ${formatWaitTime(roomQuota.nextAvailableAt)} for Next Room`}
            </span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-danger/40 bg-danger/10 p-4 text-xs font-semibold text-danger">
          {errorMsg}
        </div>
      )}
      {statusNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-300">
          {statusNotice}
        </div>
      )}

      {activeJoinedRoom && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
          <div>
            <span className="font-mono font-bold text-amber-300 uppercase">
              Active Room Lock: {activeJoinedRoom.roomId} ({activeJoinedRoom.name})
            </span>
            <p className="text-text-muted mt-0.5">
              One player ID can only stay in 1 room at a time. Rejoin or leave this room before entering another room.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => joinRoom(activeJoinedRoom.roomId)}
              className="rounded-xl bg-primary px-4 py-2 font-bold text-white hover:bg-primary-hover"
            >
              Rejoin Room
            </button>
            <button
              onClick={() => handleLeaveRoomById(activeJoinedRoom.roomId)}
              disabled={leavingRoomId === activeJoinedRoom.roomId}
              className="rounded-xl border border-danger/40 bg-danger/15 px-4 py-2 font-bold text-danger hover:bg-danger/25"
            >
              {leavingRoomId === activeJoinedRoom.roomId ? 'Leaving...' : 'Leave Room'}
            </button>
          </div>
        </div>
      )}

      {/* Join by Room Code Bar */}
      <form
        onSubmit={handleJoinByCode}
        className="glass-panel rounded-2xl border border-accent/25 bg-surface/90 p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="flex-1">
          <label className="text-[11px] font-mono font-bold text-accent uppercase tracking-wider block mb-1">
            Have a Room Code? Paste to Join Directly
          </label>
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value)}
            placeholder="Paste Room Code here (e.g. ROOM-4829)..."
            className="w-full rounded-xl border border-white/10 bg-surface-dark px-4 py-2.5 font-mono text-sm text-text uppercase placeholder:normal-case focus:border-accent focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="flex items-center justify-center space-x-2 rounded-xl bg-accent px-6 py-3 text-xs font-black uppercase tracking-wider text-black hover:opacity-90 transition sm:mt-5"
        >
          <span>Join by Code</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {/* My Created Rooms & Active Session Only (Zero Public/Other Room Exposure) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="font-display text-base font-bold text-text">Your Rooms &amp; Active Session</h2>
          <span className="text-[11px] font-mono text-text-muted">
            Other players&apos; running rooms are never listed
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {rooms.length > 0 ? (
            rooms.map((room) => (
              <div key={room.roomId} className="glass-panel action-card action-stripe-top rounded-2xl p-6 flex flex-col justify-between border border-white/10">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-accent">
                    <span className="rounded-md bg-accent/10 border border-accent/20 px-2.5 py-0.5 font-bold">
                      {room.roomId}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {room.isCreator && (
                        <span className="rounded bg-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary">
                          CREATOR
                        </span>
                      )}
                      {room.isJoined && (
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                          JOINED
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-text">{room.name}</h3>
                  <div className="mt-2 text-xs text-text-muted space-y-1">
                    <div>
                      Players: <strong className="text-text">{room.playerCount} / {room.maxPlayers}</strong> •{' '}
                      <strong className="text-text">{room.language}</strong> ({room.wordCount || 50} words)
                    </div>
                    <div>Status: <strong className="font-mono text-emerald-400">{room.state}</strong></div>
                  </div>
                </div>

                <div className="mt-6 border-t border-white/5 pt-4 flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => joinRoom(room.roomId)}
                    disabled={(!room.isJoined && (room.playerCount >= room.maxPlayers || room.state === 'IN_PROGRESS'))}
                    className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-40 transition-all"
                  >
                    {room.isJoined ? 'Enter Lobby' : room.playerCount >= room.maxPlayers ? 'Room Full' : 'Enter Room'}
                  </button>

                  <div className="flex items-center gap-2">
                    {room.isJoined && (
                      <button
                        onClick={() => handleLeaveRoomById(room.roomId)}
                        disabled={leavingRoomId === room.roomId}
                        className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/20 transition"
                      >
                        {leavingRoomId === room.roomId ? 'Leaving...' : 'Leave'}
                      </button>
                    )}

                    {room.canDelete && (
                      <button
                        onClick={() => handleDeleteRoom(room.roomId)}
                        disabled={deletingRoomId === room.roomId}
                        className="inline-flex items-center space-x-1 rounded-xl border border-danger/35 bg-danger/15 px-3 py-2 text-xs font-bold text-danger hover:bg-danger hover:text-white transition"
                        title="Permanently delete this room from database"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{deletingRoomId === room.roomId ? '...' : 'Delete'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full rounded-2xl border border-dashed border-white/10 p-10 text-center text-text-muted space-y-1.5">
              <div className="font-semibold text-sm text-text">No Created or Active Rooms</div>
              <div className="text-xs">
                Click &ldquo;Create Contest Room (3–7 Players)&rdquo; (max 2 every 15 hours) or paste a Room Code above to join directly.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CREATE CONTEST ROOM MODAL (ORGANIZED PRE-GAME DETAILS SETUP) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-primary/30 bg-surface-dark p-6 sm:p-8 shadow-2xl space-y-5 my-4">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <div className="inline-flex items-center space-x-1.5 rounded-full bg-accent/10 border border-accent/30 px-2.5 py-0.5 text-[10px] font-mono font-bold text-accent mb-1.5">
                  <Sparkles className="h-3 w-3" />
                  <span>PRE-GAME CONTEST SETUP</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-black text-text">
                  Create Multiplayer Contest Room
                </h3>
                <p className="mt-1 text-xs text-text-muted">
                  Configure match details for 3–7 players before entering the room lobby.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-white/10 bg-surface px-2.5 py-1 text-xs font-bold text-text-muted hover:text-white"
              >
                ESC
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-5">
              {/* Step 1: Room Name, Capacity, Privacy */}
              <div className="rounded-2xl border border-white/10 bg-surface/60 p-4 space-y-4">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-primary">
                  01 • Room Identity & Access
                </div>

                <div>
                  <label className="text-xs font-semibold text-text">Contest Room Title</label>
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="e.g. Dhaka Speed Showdown"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-dark px-4 py-2.5 text-sm text-text focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-text block mb-1.5">Max Racers (Min 3 – Max 7)</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[3, 4, 5, 6, 7].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setNewRoomCapacity(num)}
                          className={`rounded-xl border py-2 text-xs font-mono font-bold transition ${
                            newRoomCapacity === num
                              ? 'bg-primary border-primary text-white'
                              : 'bg-surface-dark border-white/10 text-text-muted hover:text-white'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-text block mb-1.5">Room Visibility</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewRoomPrivate(false)}
                        className={`flex items-center justify-center space-x-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                          !newRoomPrivate
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                            : 'bg-surface-dark border-white/10 text-text-muted'
                        }`}
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Public</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewRoomPrivate(true)}
                        className={`flex items-center justify-center space-x-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                          newRoomPrivate
                            ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                            : 'bg-surface-dark border-white/10 text-text-muted'
                        }`}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Private</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2: Language, Difficulty, Word Count */}
              <div className="rounded-2xl border border-white/10 bg-surface/60 p-4 space-y-4">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-accent">
                  02 • Passage & Rules
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-text block mb-1.5">Language</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'EN', label: 'English' },
                        { id: 'BN', label: 'বাঙলা' },
                      ].map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => setNewRoomLanguage(l.id)}
                          className={`rounded-xl border py-2 text-xs font-bold transition ${
                            newRoomLanguage === l.id
                              ? 'bg-accent/20 border-accent text-accent'
                              : 'bg-surface-dark border-white/10 text-text-muted'
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-text block mb-1.5">Difficulty</label>
                    <select
                      value={newRoomDifficulty}
                      onChange={(e) => setNewRoomDifficulty(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-surface-dark px-3 py-2 text-xs text-text focus:border-primary focus:outline-none"
                    >
                      <option value="EASY">Easy</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="ADVANCED">Hard</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-text block mb-1.5">Word Count (15–400)</label>
                    <input
                      type="number"
                      min="15"
                      max="400"
                      disabled={useCreateCustomText}
                      value={newRoomWordCount}
                      onChange={(e) => setNewRoomWordCount(parseInt(e.target.value, 10) || 50)}
                      className="w-full rounded-xl border border-white/10 bg-surface-dark px-3 py-2 font-mono text-xs text-text focus:border-primary focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setUseCreateCustomText(!useCreateCustomText)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        useCreateCustomText
                          ? 'border-accent bg-accent/20 text-accent'
                          : 'border-white/10 bg-surface-dark text-text-muted hover:text-text'
                      }`}
                    >
                      {useCreateCustomText ? '✓ Using Custom Pasted Text' : '+ Use Custom Passage Text'}
                    </button>
                    {useCreateCustomText && (
                      <span className="text-[11px] font-mono text-text-muted">
                        {newRoomCustomText.trim() ? newRoomCustomText.trim().split(/\s+/).filter(Boolean).length : 0} words
                      </span>
                    )}
                  </div>
                  {useCreateCustomText && (
                    <textarea
                      rows={3}
                      value={newRoomCustomText}
                      onChange={(e) => setNewRoomCustomText(e.target.value)}
                      placeholder="Paste or type custom words for all players in this contest (minimum 3 words)..."
                      className="w-full rounded-xl border border-white/10 bg-surface-dark px-3.5 py-2.5 text-xs font-mono text-text focus:border-accent focus:outline-none"
                    />
                  )}
                </div>
              </div>

              {/* Step 3: Track Theme (with Demo Pictures), Camera Angle & Your Vehicle */}
              <div className="rounded-2xl border border-white/10 bg-surface/60 p-4 space-y-4">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                  03 • Track Environment, Camera & Hypercar
                </div>

                <TrackEnvironmentSelector
                  value={newRoomTrackTheme}
                  onChange={setNewRoomTrackTheme}
                  compact={true}
                />

                <CameraAngleSelector value={cameraMode} onChange={setCameraMode} />

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-text block mb-1.5">Your Hypercar</label>
                    <select
                      value={selectedCar}
                      onChange={(e) => setSelectedCar(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-surface-dark px-3 py-2.5 text-xs text-text focus:border-primary focus:outline-none"
                    >
                      {VEHICLE_CLASSES.map((car) => (
                        <option key={car.id} value={car.id}>{car.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-white/10 bg-surface px-5 py-2.5 text-xs font-semibold text-text-muted hover:text-text"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-primary to-accent px-6 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-primary/25 hover:opacity-95"
                >
                  Create & Enter Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MultiplayerPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-20 text-center text-xs font-mono text-text-muted">
          Loading Multiplayer Arena...
        </div>
      }
    >
      <MultiplayerContent />
    </Suspense>
  );
}
