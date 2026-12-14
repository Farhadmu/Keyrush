'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Flame, Check, X, Users } from 'lucide-react';
import { getCurrentUser, getAuthToken, isTokenExpiringSoon, refreshAccessToken } from '../lib/api';
import { getUserRole } from '../lib/roleGuard';
import { getRacingSocket } from '../lib/socket';

export interface RoomInvitePayload {
  inviteId: string;
  roomId: string;
  roomName: string;
  fromUserId: string;
  fromUsername: string;
  language: string;
  difficulty: string;
  wordCount: number;
  playerCount: number;
  maxPlayers: number;
  minPlayers: number;
  sentAt: number;
}

export default function GlobalInviteListener() {
  const router = useRouter();
  const [invites, setInvites] = useState<RoomInvitePayload[]>([]);

  useEffect(() => {
    const user = getCurrentUser();
    if (!user) return;
    if (getUserRole(user) === 'ADMIN') return;

    let cancelled = false;
    const handleInvited = (payload: RoomInvitePayload) => {
      setInvites((prev) => {
        if (prev.some((i) => i.roomId === payload.roomId && i.fromUserId === payload.fromUserId)) {
          return prev;
        }
        return [payload, ...prev].slice(0, 3);
      });
    };

    const initSocket = async () => {
      if (isTokenExpiringSoon(getAuthToken())) {
        const refreshed = await refreshAccessToken();
        if (!refreshed || cancelled) return;
      }
      if (cancelled) return;
      const socket = getRacingSocket();
      socket.off('room:invited', handleInvited);
      socket.on('room:invited', handleInvited);
      if (!socket.connected) {
        socket.connect();
      }
    };

    initSocket();

    return () => {
      cancelled = true;
      const socket = getRacingSocket();
      socket.off('room:invited', handleInvited);
    };
  }, []);

  if (invites.length === 0) return null;

  const handleAccept = (invite: RoomInvitePayload) => {
    setInvites((prev) => prev.filter((i) => i.inviteId !== invite.inviteId));
    router.push(`/multiplayer?join=${encodeURIComponent(invite.roomId)}`);
  };

  const handleDismiss = (inviteId: string) => {
    setInvites((prev) => prev.filter((i) => i.inviteId !== inviteId));
  };

  return (
    <div className="fixed bottom-4 right-4 z-[70] flex flex-col gap-3 max-w-sm w-full px-4 sm:px-0">
      {invites.map((inv) => (
        <div
          key={inv.inviteId}
          className="rounded-2xl border border-accent/40 bg-surface-dark/95 p-4 shadow-2xl backdrop-blur-xl animate-in slide-in-from-right-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center space-x-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/20 text-accent">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-accent">
                  Contest Room Invite
                </div>
                <div className="text-sm font-bold text-text">{inv.roomName}</div>
              </div>
            </div>
            <button
              onClick={() => handleDismiss(inv.inviteId)}
              className="p-1 rounded-lg text-text-muted hover:text-text"
              title="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2.5 text-xs text-text-muted space-y-1">
            <div>
              <strong className="text-text">{inv.fromUsername}</strong> invited you to race!
            </div>
            <div className="flex items-center space-x-2 font-mono text-[11px] text-text-dim">
              <span className="px-1.5 py-0.5 rounded bg-white/5 text-accent">{inv.roomId}</span>
              <span>• {inv.language}</span>
              <span>• {inv.wordCount}w</span>
              <span className="inline-flex items-center space-x-1">
                <Users className="h-3 w-3" />
                <span>{inv.playerCount}/{inv.maxPlayers}</span>
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center space-x-2">
            <button
              onClick={() => handleAccept(inv)}
              className="flex-1 flex items-center justify-center space-x-1.5 rounded-xl bg-gradient-to-r from-primary to-accent py-2 text-xs font-bold text-white shadow-lg shadow-primary/25 hover:opacity-95"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Join Room</span>
            </button>
            <button
              onClick={() => handleDismiss(inv.inviteId)}
              className="rounded-xl border border-white/10 bg-surface px-3 py-2 text-xs font-semibold text-text-muted hover:text-text"
            >
              Decline
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
