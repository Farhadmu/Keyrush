import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { RoomManager, RoomState } from './room.manager';
import { UsersService } from '../users/users.service';
import { normalizeRole } from '../auth/roles.enum';

@WebSocketGateway({
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);

      const configured = (process.env.CORS_ORIGIN || '')
        .split(',')
        .map(o => o.trim().replace(/\/$/, ''))
        .filter(Boolean);

      const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
      const isVercel = /\.vercel\.app$/.test(origin);
      const isNetlify = /\.netlify\.app$/.test(origin);
      const isRender = /\.onrender\.com$/.test(origin);
      const isConfigured = configured.includes('*') || configured.includes(origin);

      if (isLocalhost || isVercel || isNetlify || isRender || isConfigured || configured.length === 0) {
        return callback(null, true);
      }
      return callback(new Error(`WebSocket CORS origin rejected: ${origin}`), false);
    },
    credentials: true,
  },
  namespace: '/racing',
})
export class MultiplayerGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private countdownTimers: Map<string, NodeJS.Timeout> = new Map();
  private disconnectGraceTimers: Map<string, NodeJS.Timeout> = new Map();

  constructor(
    private readonly roomManager: RoomManager,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const authHeader = client.handshake.headers.authorization;
      const token = client.handshake.auth?.token || (authHeader ? authHeader.replace('Bearer ', '') : null);

      // Allow spectators to connect without full token if marked as spectator
      if (!token && client.handshake.query?.spectator === 'true') {
        client.data.isSpectator = true;
        client.emit('race:connected', { role: 'SPECTATOR' });
        return;
      }

      if (!token) {
        client.emit('race:error', {
          code: 'UNAUTHORIZED_GUEST',
          message: 'Guest users cannot participate in multiplayer races. Please log in.',
        });
        client.disconnect();
        return;
      }

      const secret = process.env.JWT_SECRET;
      if (!secret && process.env.NODE_ENV === 'production') {
        throw new Error('CRITICAL: JWT_SECRET missing in production');
      }
      const payload = this.jwtService.verify(token, {
        secret: secret || 'keyrush_jwt_secret_dev_key_2026',
      });

      if (!payload || !payload.sub) {
        client.emit('race:error', { code: 'INVALID_TOKEN', message: 'Session expired or invalid.' });
        client.disconnect();
        return;
      }

      client.data.user = {
        userId: payload.sub,
        username: payload.username,
        roles: payload.roles || ['PLAYER'],
      };

      const userRoles = (client.data.user.roles || []).map((r: string) => normalizeRole(r));
      if (!userRoles.includes('ADMIN')) {
        this.roomManager.registerOnlinePlayer(payload.sub, payload.username, client.id);
      }
      client.join(`user:${payload.sub}`);

      client.emit('race:connected', {
        userId: payload.sub,
        username: payload.username,
      });
    } catch (err) {
      client.emit('race:error', {
        code: 'AUTH_FAILED',
        message: 'Authentication error during socket handshake.',
      });
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    // Clean up spectator
    if (client.data?.currentSpectatingRoom) {
      this.roomManager.removeSpectator(client.data.currentSpectatingRoom, client.id);
    }

    const user = client.data?.user;
    const roomId = client.data?.currentRoomId;

    if (user) {
      this.roomManager.unregisterOnlineSocket(user.userId, client.id);
    }

    if (user && roomId) {
      const room = this.roomManager.getRoom(roomId);
      const participant = room?.participants.get(user.userId);
      if (room && room.state === RoomState.IN_PROGRESS && !participant?.exitedRace) {
        // Active race: Apply 15-second disconnect grace period
        this.roomManager.markPlayerDisconnected(roomId, user.userId);
        this.server.to(roomId).emit('race:playerDisconnected', {
          userId: user.userId,
          username: user.username,
          graceSeconds: 15,
        });

        const timerKey = `${roomId}:${user.userId}`;
        const timer = setTimeout(() => {
          this.disconnectGraceTimers.delete(timerKey);
          try {
            const { remainingCount } = this.roomManager.leaveRoom(roomId, user.userId);
            this.server.to(roomId).emit('race:playerLeft', {
              userId: user.userId,
              username: user.username,
              remainingCount,
            });
          } catch (e) {}
        }, 15000);

        this.disconnectGraceTimers.set(timerKey, timer);
      } else if (room && participant && !participant.finished) {
        // Lobby or waiting: Leave immediately
        try {
          const { remainingCount } = this.roomManager.leaveRoom(roomId, user.userId);
          this.server.to(roomId).emit('race:playerLeft', {
            userId: user.userId,
            username: user.username,
            remainingCount,
          });
        } catch (e) {}
      }
    }
  }

  // Real-time online player search inside room lobby
  @SubscribeMessage('players:search')
  handleSearchOnlinePlayers(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { query?: string; roomId?: string },
  ) {
    const user = client.data.user;
    if (!user) return;
    const players = this.roomManager.searchOnlinePlayers(
      data?.query || '',
      user.userId,
      data?.roomId,
    );
    client.emit('players:searchResults', { players });
  }

  // Send real-time room invite to an online player
  @SubscribeMessage('room:invite')
  async handleInvitePlayer(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; targetUserId: string },
  ) {
    const user = client.data.user;
    if (!user) return;

    const room = await this.roomManager.getRoomOrHydrate(this.roomManager.normalizeRoomCode(data.roomId));
    if (!room) {
      return client.emit('race:error', { code: 'ROOM_NOT_FOUND', message: 'Contest room not found.' });
    }

    const isAllowedToInvite =
      (room.creatorUserId || room.hostUserId) === user.userId || room.participants.has(user.userId);
    if (!isAllowedToInvite) {
      return client.emit('race:error', { code: 'FORBIDDEN', message: 'You are not a member of this contest room.' });
    }

    const invitePayload = {
      inviteId: `inv_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      roomId: room.roomId,
      roomName: room.name,
      fromUserId: user.userId,
      fromUsername: user.username,
      language: room.language || 'EN',
      difficulty: room.difficulty || 'MEDIUM',
      wordCount: room.wordCount || room.passage?.wordCount || 50,
      playerCount: room.participants.size,
      maxPlayers: room.maxPlayers,
      minPlayers: room.minPlayers,
      sentAt: Date.now(),
    };

    this.server.to(`user:${data.targetUserId}`).emit('room:invited', invitePayload);
    client.emit('room:inviteSent', { targetUserId: data.targetUserId, roomId: room.roomId });
  }

  // Host updates room contest settings before starting
  @SubscribeMessage('room:updateSettings')
  async handleUpdateRoomSettings(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      roomId: string;
      name?: string;
      maxPlayers?: number;
      language?: string;
      difficulty?: string;
      wordCount?: number;
      trackTheme?: string;
      isPrivate?: boolean;
      regeneratePassage?: boolean;
      customPassageContent?: string;
    },
  ) {
    const user = client.data.user;
    if (!user) return;

    try {
      const room = await this.roomManager.updateRoomSettings(data.roomId, user.userId, data);
      this.server.to(room.roomId).emit('room:updated', this.serializeRoomLobby(room));
    } catch (err: any) {
      client.emit('race:error', { code: 'SETTINGS_FAILED', message: err.message });
    }
  }

  private serializeRoomLobby(room: any) {
    return {
      roomId: room.roomId,
      name: room.name,
      creatorUserId: room.creatorUserId || room.hostUserId,
      hostUserId: room.hostUserId,
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      isPrivate: room.isPrivate,
      language: room.language || 'EN',
      difficulty: room.difficulty || 'MEDIUM',
      wordCount: room.wordCount || room.passage?.wordCount || 50,
      trackTheme: room.trackTheme || 'neon_city',
      state: room.state,
      passage: room.passage,
      lastRaceResults: room.lastRaceResults || null,
      participants: Array.from(room.participants.values()).map((p: any) => ({
        userId: p.userId,
        username: p.username,
        carId: p.carId,
        isReady: p.isReady,
        finished: p.finished,
        exitedRace: p.exitedRace,
      })),
    };
  }

  @SubscribeMessage('race:join')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; carId?: string },
  ) {
    const user = client.data.user;
    if (!user) {
      return client.emit('race:error', {
        code: 'UNAUTHENTICATED',
        message: 'You must be logged in to join a race.',
      });
    }

    // Role Restriction: ADMIN cannot participate in player racing
    const userRoles = (user.roles || []).map((r: string) => normalizeRole(r));
    if (userRoles.includes('ADMIN')) {
      return client.emit('race:error', {
        code: 'ROLE_RESTRICTION',
        message: 'Administrators cannot participate in player races. Please use an authorized PLAYER account to race.',
      });
    }

    try {
      const { room, participant } = await this.roomManager.joinRoom(
        data.roomId,
        user,
        client.id,
        data.carId || 'car_cyber_phantom',
      );

      client.data.currentRoomId = room.roomId;
      client.join(room.roomId);

      client.emit('race:joined', {
        ...this.serializeRoomLobby(room),
        reconnectToken: participant.reconnectToken,
      });

      // Broadcast updated participant list to other players in the room
      client.to(room.roomId).emit('race:playerJoined', {
        participant: {
          userId: participant.userId,
          username: participant.username,
          carId: participant.carId,
          isReady: participant.isReady,
          finished: participant.finished,
          exitedRace: participant.exitedRace,
        },
        currentCount: room.participants.size,
      });
    } catch (err: any) {
      client.emit('race:error', {
        code: 'JOIN_FAILED',
        message: err.message || 'Could not join room.',
      });
    }
  }

  @SubscribeMessage('race:reconnect')
  async handleReconnect(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; userId: string; reconnectToken: string },
  ) {
    try {
      const timerKey = `${data.roomId}:${data.userId}`;
      if (this.disconnectGraceTimers.has(timerKey)) {
        clearTimeout(this.disconnectGraceTimers.get(timerKey)!);
        this.disconnectGraceTimers.delete(timerKey);
      }

      const { room, participant } = await this.roomManager.reconnectPlayer(
        data.roomId,
        data.userId,
        data.reconnectToken,
        client.id,
      );

      client.data.user = { userId: participant.userId, username: participant.username, roles: ['PLAYER'] };
      client.data.currentRoomId = room.roomId;
      client.join(room.roomId);

      client.emit('race:reconnected', {
        roomState: room.state,
        passage: room.passage,
        raceStartedAt: room.raceStartedAt,
        myProgress: participant.progressPercent,
      });

      client.to(room.roomId).emit('race:playerReconnected', {
        userId: participant.userId,
        username: participant.username,
      });
    } catch (err: any) {
      client.emit('race:error', { code: 'RECONNECT_FAILED', message: err.message });
    }
  }

  // Spectator Mode
  @SubscribeMessage('spectator:join')
  handleSpectatorJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    try {
      const room = this.roomManager.addSpectator(data.roomId, client.id);
      client.data.currentSpectatingRoom = room.roomId;
      client.join(room.roomId);

      const participantsList = Array.from(room.participants.values()).map(p => ({
        userId: p.userId,
        username: p.username,
        carId: p.carId,
        progressPercent: p.progressPercent,
        netWpm: p.netWpm,
        speed: p.speed,
        rankPosition: p.rankPosition,
      }));

      client.emit('spectator:joined', {
        roomId: room.roomId,
        name: room.name,
        state: room.state,
        passage: room.passage,
        participants: participantsList,
        spectatorCount: room.spectators.size,
      });
    } catch (err: any) {
      client.emit('race:error', { code: 'SPECTATE_FAILED', message: err.message });
    }
  }

  @SubscribeMessage('spectator:leave')
  handleSpectatorLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    this.roomManager.removeSpectator(data.roomId, client.id);
    client.leave(data.roomId);
    client.data.currentSpectatingRoom = null;
    client.emit('spectator:left', { roomId: data.roomId });
  }

  @SubscribeMessage('race:ready')
  handleReady(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; isReady: boolean; carId?: string },
  ) {
    const user = client.data.user;
    if (!user) return;

    try {
      const { room, canStart } = this.roomManager.setPlayerReady(data.roomId, user.userId, data.isReady, data.carId);

      this.server.to(room.roomId).emit('race:readyUpdate', {
        userId: user.userId,
        isReady: data.isReady,
        carId: data.carId,
        canStart,
        participants: Array.from(room.participants.values()).map((p) => ({
          userId: p.userId,
          username: p.username,
          carId: p.carId,
          isReady: p.isReady,
        })),
      });

      if (canStart && room.state === RoomState.WAITING) {
        this.startCountdown(room.roomId);
      }
    } catch (err: any) {
      client.emit('race:error', { code: 'READY_FAILED', message: err.message });
    }
  }

  private startCountdown(roomId: string) {
    const room = this.roomManager.getRoom(roomId);
    if (!room) return;
    if (this.countdownTimers.has(roomId)) return;

    room.state = RoomState.COUNTDOWN;
    let countdown = 3;

    const timer = setInterval(() => {
      if (room.participants.size < room.minPlayers) {
        clearInterval(timer);
        this.countdownTimers.delete(roomId);
        room.state = RoomState.WAITING;
        this.server.to(room.roomId).emit('race:countdownAborted', {
          message: `Countdown cancelled: Minimum ${room.minPlayers} players required to race.`,
        });
        return;
      }

      this.server.to(room.roomId).emit('race:countdown', {
        secondsRemaining: countdown,
        passage: room.passage,
      });

      countdown--;

      if (countdown < 0) {
        clearInterval(timer);
        this.countdownTimers.delete(roomId);
        room.state = RoomState.IN_PROGRESS;
        room.raceStartedAt = Date.now();
        for (const p of room.participants.values()) {
          p.exitedRace = false;
          p.finished = false;
          p.speed = 0;
          p.progressPercent = 0;
          this.roomManager.updatePlayerPresence(p.userId, 'IN_RACE', room.roomId);
        }

        this.server.to(room.roomId).emit('race:started', {
          raceStartedAt: room.raceStartedAt,
          roomId: room.roomId,
        });
      }
    }, 1000);

    this.countdownTimers.set(roomId, timer);
  }

  @SubscribeMessage('race:typing')
  handleTypingUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      roomId: string;
      textBuffer?: string;
      typedIndex?: number;
      errorCount?: number;
      rawInputCount?: number;
      sequenceNumber?: number;
      clientTimestamp?: number;
    },
  ) {
    const user = client.data.user;
    if (!user) return;

    const { participant, raceFinished } = this.roomManager.updatePlayerTyping(
      data.roomId,
      user.userId,
      data,
    );

    if (!participant) return;

    const room = this.roomManager.getRoom(data.roomId);
    const targetRoomId = room?.roomId || data.roomId;

    // Broadcast authoritative position tick to room and spectators
    this.server.to(targetRoomId).emit('race:progress', {
      userId: participant.userId,
      username: participant.username,
      typedIndex: participant.typedIndex,
      progressPercent: participant.progressPercent,
      netWpm: participant.netWpm,
      rawWpm: participant.rawWpm,
      accuracy: participant.accuracy,
      speed: participant.speed,
      rankPosition: participant.rankPosition,
      nitroActive: participant.nitroActive,
      finished: participant.finished,
      finishTimeMs: participant.finishTimeMs,
      errorCount: participant.errorCount,
      isFlaggedSuspicious: participant.isFlaggedSuspicious,
    });

    if (participant.finished && participant.progressPercent === 100 && room) {
      this.server.to(targetRoomId).emit('race:playerFinished', {
        roomId: room.roomId,
        userId: participant.userId,
        username: participant.username,
        carId: participant.carId,
        rankPosition: participant.rankPosition,
        finishTimeMs: participant.finishTimeMs,
        netWpm: participant.netWpm,
        rawWpm: participant.rawWpm,
        accuracy: participant.accuracy,
        errorCount: participant.errorCount,
        standings: this.roomManager.buildStandingsSnapshot(room),
      });
    }

    if (raceFinished && room) {
      const podium = this.roomManager.buildStandingsSnapshot(room);
      this.server.to(targetRoomId).emit('race:ended', {
        roomId: room.roomId,
        podium,
      });
    }
  }

  /**
   * Mid-game exit: player exits the active race screen back to the Room Lobby
   * WITHOUT completely leaving the room!
   */
  @SubscribeMessage('race:exitToRoom')
  handleExitRaceToRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const user = client.data.user;
    if (!user) return;

    try {
      const { room, participant, raceFinished, podium } = this.roomManager.exitActiveRaceToRoom(
        data.roomId,
        user.userId,
      );

      client.emit('race:exitedToRoom', {
        ...this.serializeRoomLobby(room),
        exitedUserId: participant.userId,
      });

      this.server.to(room.roomId).emit('race:playerExitedToLobby', {
        userId: participant.userId,
        username: participant.username,
        roomState: room.state,
      });

      if (raceFinished && podium) {
        this.server.to(room.roomId).emit('race:ended', {
          roomId: room.roomId,
          podium,
        });
      }
    } catch (err: any) {
      client.emit('race:error', { code: 'EXIT_FAILED', message: err.message });
    }
  }

  /**
   * Finisher returns from Separate Result Page back to their Room Lobby
   * for waiting on others or playing the next contest.
   */
  @SubscribeMessage('race:returnToRoom')
  async handleReturnToRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; carId?: string },
  ) {
    const user = client.data.user;
    if (!user) return;

    try {
      const { room } = await this.roomManager.joinRoom(data.roomId, user, client.id, data.carId || 'car_cyber_phantom');
      client.data.currentRoomId = room.roomId;
      client.join(room.roomId);

      const lobby = this.serializeRoomLobby(room);
      client.emit('race:returnedToRoom', lobby);
      this.server.to(room.roomId).emit('room:updated', lobby);
    } catch (err: any) {
      client.emit('race:error', { code: 'RETURN_FAILED', message: err.message });
    }
  }

  notifyRoomDeleted(roomId: string, participantUserIds: string[] = []) {
    const timer = this.countdownTimers.get(roomId);
    if (timer) {
      clearInterval(timer);
      this.countdownTimers.delete(roomId);
    }
    const payload = { roomId, message: 'This room was permanently deleted by its creator.' };
    this.server.to(roomId).emit('room:deleted', payload);
    for (const uid of participantUserIds) {
      this.server.to(`user:${uid}`).emit('room:deleted', payload);
    }
    if (typeof (this.server as any).in === 'function') {
      try {
        (this.server as any).in(roomId).socketsLeave(roomId);
      } catch {}
    }
  }

  notifyPlayerLeft(roomId: string, userId: string, username: string, remainingCount: number) {
    this.server.to(roomId).emit('race:playerLeft', {
      userId,
      username,
      remainingCount,
    });
  }

  @SubscribeMessage('room:delete')
  async handleDeleteRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const user = client.data.user;
    if (!user) return;

    try {
      const res = await this.roomManager.deleteRoom(data.roomId, user.userId);
      client.data.currentRoomId = null;
      this.notifyRoomDeleted(res.roomId, res.participantUserIds);
    } catch (err: any) {
      client.emit('race:error', { code: 'DELETE_FAILED', message: err.message });
    }
  }

  @SubscribeMessage('race:leave')
  handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const user = client.data.user;
    if (!user) return;

    try {
      const { room, remainingCount } = this.roomManager.leaveRoom(data.roomId, user.userId);
      client.leave(room.roomId);
      client.data.currentRoomId = null;

      this.server.to(room.roomId).emit('race:playerLeft', {
        userId: user.userId,
        username: user.username,
        remainingCount,
      });

      client.emit('race:left', { roomId: room.roomId });
    } catch (err: any) {
      client.emit('race:error', { code: 'LEAVE_FAILED', message: err.message });
    }
  }
}
