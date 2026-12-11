'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, getCurrentUser, UserSession } from '../../../lib/api';
import { getRacingSocket } from '../../../lib/socket';
import { Trophy, ArrowLeft, Clock, Flame, Target, Award, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

function ResultContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomId = searchParams.get('roomId') || '';

  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [roomName, setRoomName] = useState<string>('Multiplayer Contest');
  const [passageTitle, setPassageTitle] = useState<string>('');
  const [standings, setStandings] = useState<any[]>([]);
  const [myResult, setMyResult] = useState<any | null>(null);
  const [raceInProgress, setRaceInProgress] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = getCurrentUser();
    setCurrentUser(user);

    // Load cached immediate finisher snapshot if navigated directly upon crossing line
    if (roomId && typeof window !== 'undefined') {
      const cachedRaw = sessionStorage.getItem(`keyrush_finish_${roomId}`);
      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw);
          setMyResult(cached);
          if (Array.isArray(cached.standings)) {
            setStandings(cached.standings);
          }
          if (cached.rankPosition === 1) {
            confetti({ particleCount: 130, spread: 80, origin: { y: 0.5 } });
          }
        } catch {
          // ignore
        }
      }
    }

    fetchLatestRoomResults(user);

    // Listen to live socket updates while others finish behind you
    const socket = getRacingSocket();
    if (!socket.connected && user) {
      socket.connect();
    }

    const handleProgress = (data: any) => {
      setStandings((prev) => {
        if (!prev.some((p) => p.userId === data.userId)) return prev;
        return prev
          .map((p) => (p.userId === data.userId ? { ...p, ...data } : p))
          .sort((a, b) => (a.rankPosition || 999) - (b.rankPosition || 999));
      });
    };

    const handlePlayerFinished = (data: any) => {
      if (data.roomId !== roomId) return;
      if (Array.isArray(data.standings)) {
        setStandings(data.standings);
        if (user) {
          const mine = data.standings.find((s: any) => s.userId === user.id);
          if (mine) setMyResult(mine);
        }
      }
    };

    const handleRaceEnded = (data: any) => {
      if (data.roomId !== roomId) return;
      setRaceInProgress(false);
      if (Array.isArray(data.podium)) {
        setStandings(data.podium);
        if (user) {
          const mine = data.podium.find((s: any) => s.userId === user.id);
          if (mine) setMyResult(mine);
        }
      }
    };

    const handleReturnedToRoom = () => {
      router.push(`/multiplayer?roomId=${encodeURIComponent(roomId)}`);
    };

    socket.on('race:progress', handleProgress);
    socket.on('race:playerFinished', handlePlayerFinished);
    socket.on('race:ended', handleRaceEnded);
    socket.on('race:returnedToRoom', handleReturnedToRoom);

    return () => {
      socket.off('race:progress', handleProgress);
      socket.off('race:playerFinished', handlePlayerFinished);
      socket.off('race:ended', handleRaceEnded);
      socket.off('race:returnedToRoom', handleReturnedToRoom);
    };
  }, [roomId]);

  const fetchLatestRoomResults = async (user: UserSession | null) => {
    if (!roomId) {
      setLoading(false);
      return;
    }
    try {
      const data = await api.getRoomResults(roomId);
      setRoomName(data.roomName || 'Multiplayer Contest');
      setPassageTitle(data.passageTitle || '');
      setRaceInProgress(!!data.raceInProgress);
      if (Array.isArray(data.results)) {
        setStandings(data.results);
        if (user) {
          const mine = data.results.find((r: any) => r.userId === user.id);
          if (mine) setMyResult(mine);
        }
      }
    } catch {
      // keep cached sessionStorage result if API fails
    } finally {
      setLoading(false);
    }
  };

  const handleBackToRoom = () => {
    if (!roomId) {
      router.push('/multiplayer');
      return;
    }
    const socket = getRacingSocket();
    if (socket.connected) {
      socket.emit('race:returnToRoom', { roomId });
      // Fallback route push in case socket ack arrives fast
      setTimeout(() => {
        router.push(`/multiplayer?roomId=${encodeURIComponent(roomId)}`);
      }, 200);
    } else {
      router.push(`/multiplayer?roomId=${encodeURIComponent(roomId)}`);
    }
  };

  if (loading && !myResult) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="mt-4 text-xs font-mono text-text-muted">Loading your race performance & ranking...</p>
      </div>
    );
  }

  if (!roomId || (!myResult && standings.length === 0)) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
        <AlertCircle className="mx-auto h-12 w-12 text-secondary" />
        <h2 className="font-display text-2xl font-bold text-text">No Race Result Found</h2>
        <Link
          href="/multiplayer"
          className="inline-flex items-center space-x-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Contest Rooms</span>
        </Link>
      </div>
    );
  }

  const finishSeconds = myResult?.finishTimeMs ? (myResult.finishTimeMs / 1000).toFixed(1) : '—';
  const myRank = myResult?.rankPosition || 1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="glass-panel action-stripe-top rounded-3xl border border-primary/40 bg-surface-dark/95 p-6 sm:p-10 shadow-2xl space-y-8">
        {/* Top Result Celebration */}
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/20 text-primary">
            <Trophy className="h-8 w-8 text-warning" />
          </div>

          <div className="inline-block rounded-full bg-accent/15 border border-accent/30 px-3 py-1 font-mono text-[11px] font-bold text-accent">
            ROOM: {roomId}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-black text-text">
            {myRank === 1 ? '🏆 1ST PLACE FINISH!' : `🏁 FINISHED RANK #${myRank}`}
          </h1>
          <p className="text-xs text-text-muted font-mono">
            {roomName} {passageTitle ? `• ${passageTitle}` : ''}
          </p>
        </div>

        {/* Individual Score & Performance Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-primary/25 bg-surface p-4 text-center">
            <Flame className="h-4 w-4 text-accent mx-auto mb-1" />
            <div className="font-mono text-3xl font-black text-accent">{myResult?.netWpm ?? 0}</div>
            <div className="text-[11px] font-bold uppercase text-text-muted mt-1">Net WPM</div>
          </div>

          <div className="rounded-2xl border border-emerald-500/25 bg-surface p-4 text-center">
            <Target className="h-4 w-4 text-emerald-400 mx-auto mb-1" />
            <div className="font-mono text-3xl font-black text-emerald-400">{myResult?.accuracy ?? 100}%</div>
            <div className="text-[11px] font-bold uppercase text-text-muted mt-1">Accuracy</div>
          </div>

          <div className="rounded-2xl border border-amber-400/25 bg-surface p-4 text-center">
            <Award className="h-4 w-4 text-amber-400 mx-auto mb-1" />
            <div className="font-mono text-3xl font-black text-amber-300">#{myRank}</div>
            <div className="text-[11px] font-bold uppercase text-text-muted mt-1">Your Rank</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-surface p-4 text-center">
            <Clock className="h-4 w-4 text-primary mx-auto mb-1" />
            <div className="font-mono text-3xl font-black text-text">{finishSeconds}s</div>
            <div className="text-[11px] font-bold uppercase text-text-muted mt-1">Finish Time</div>
          </div>
        </div>

        {/* Live Contest Rankings Table */}
        <div className="rounded-2xl border border-white/10 bg-surface/60 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-text">
              Contest Standings & Rankings
            </h2>
            {raceInProgress && (
              <span className="inline-flex items-center space-x-1.5 text-[11px] font-mono text-accent animate-pulse">
                <span className="h-2 w-2 rounded-full bg-accent" />
                <span>Others still racing...</span>
              </span>
            )}
          </div>

          <div className="divide-y divide-white/5">
            {standings.map((p, idx) => {
              const isMe = currentUser && p.userId === currentUser.id;
              const rank = p.rankPosition || idx + 1;
              return (
                <div
                  key={p.userId || idx}
                  className={`flex items-center justify-between py-3 px-3 rounded-xl my-1 text-xs ${
                    isMe ? 'bg-primary/20 border border-primary/40' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full font-bold font-mono ${
                        rank === 1
                          ? 'bg-amber-400 text-black'
                          : rank === 2
                          ? 'bg-slate-300 text-black'
                          : rank === 3
                          ? 'bg-amber-700 text-white'
                          : 'bg-surface-dark text-text-muted'
                      }`}
                    >
                      #{rank}
                    </span>
                    <div>
                      <div className="font-bold text-text flex items-center space-x-1.5">
                        <span>{p.username}</span>
                        {isMe && <span className="text-[10px] font-mono text-accent">(YOU)</span>}
                      </div>
                      <div className="text-[10px] font-mono text-text-muted">
                        {p.exitedRace
                          ? 'Returned to Room'
                          : p.finished
                          ? `Finished in ${(p.finishTimeMs / 1000).toFixed(1)}s`
                          : 'Racing...'}
                      </div>
                    </div>
                  </div>

                  <div className="font-mono text-right">
                    <div className="font-bold text-accent">{p.netWpm ?? 0} WPM</div>
                    <div className="text-[10px] text-text-muted">{p.accuracy ?? 100}% Acc</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Back to Room Action */}
        <div className="flex justify-center pt-2">
          <button
            onClick={handleBackToRoom}
            className="flex items-center space-x-2 rounded-2xl bg-gradient-to-r from-primary to-accent px-8 py-3.5 text-xs font-black uppercase tracking-wider text-white shadow-xl shadow-primary/30 hover:opacity-95 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Room ({roomId})</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MultiplayerResultPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-20 text-center text-xs font-mono text-text-muted">
          Loading Contest Results...
        </div>
      }
    >
      <ResultContent />
    </Suspense>
  );
}
