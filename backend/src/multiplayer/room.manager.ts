import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { TypingService } from '../typing/typing.service';
import { RacingService } from '../racing/racing.service';
import { RedisService } from '../common/redis/redis.service';
import { AiService } from '../common/ai/ai.service';

export enum RoomState {
  WAITING = 'WAITING',
  READY = 'READY',
  COUNTDOWN = 'COUNTDOWN',
  IN_PROGRESS = 'IN_PROGRESS',
  FINISHED = 'FINISHED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
}

export interface RoomParticipant {
  userId: string;
  username: string;
  socketId: string;
  isGuest: boolean;
  isReady: boolean;
  carId: string;
  joinedAt: Date;
  reconnectToken: string;
  // Live race state (server-authoritative)
  typedIndex: number;
  errorCount: number;
  rawInputCount: number;
  streak: number;
  nitroActive: boolean;
  nitroEndsAt: number;
  progressPercent: number;
  netWpm: number;
  rawWpm: number;
  accuracy: number;
  speed: number;
  rankPosition: number;
  finished: boolean;
  finishTimeMs: number;
  disconnectedAt: Date | null;
  isFlaggedSuspicious: boolean;
  suspicionReason: string;
  lastWpm: number;
  lastUpdateTimestamp: number;
  lastSequenceNumber?: number;
  exitedRace?: boolean;
}

export interface RaceFinisherResult {
  userId: string;
  username: string;
  carId: string;
  rankPosition: number;
  netWpm: number;
  rawWpm: number;
  accuracy: number;
  errorCount: number;
  finishTimeMs: number;
  finished: boolean;
  exitedRace?: boolean;
}

export interface OnlinePlayerPresence {
  userId: string;
  username: string;
  socketIds: Set<string>;
  status: 'ONLINE' | 'IN_LOBBY' | 'IN_RACE';
  currentRoomId?: string;
  updatedAt: number;
}

export interface MultiplayerRoom {
  roomId: string;
  name: string;
  isPrivate: boolean;
  passcode?: string;
  hostUserId: string;
  minPlayers: number; // strictly 3 for player contests (2 allowed for tournament heats)
  maxPlayers: number; // strictly 3 to 7 for player contests (default 7)
  language: string;
  difficulty: string;
  wordCount: number;
  trackTheme: string;
  allowedUserIds?: string[]; // For tournament/competition heats: only assigned users can join
  state: RoomState;
  passage: {
    id: string;
    title: string;
    content: string;
    wordCount: number;
    charCount: number;
  };
  participants: Map<string, RoomParticipant>; // key: userId
  spectators: Set<string>; // set of socketIds/userIds (does NOT count towards participant limits)
  countdownSeconds: number;
  raceStartedAt: number | null;
  createdAt: Date;
  expiresAt: Date;
  replaySnapshots: Array<{
    timeMs: number;
    positions: Array<{ userId: string; progress: number; wpm: number; speed: number }>;
  }>;
  lastRaceResults?: {
    raceId?: string;
    finishedAt: number;
    passageTitle: string;
    raceInProgress: boolean;
    results: RaceFinisherResult[];
  };
}

@Injectable()
export class RoomManager {
  private readonly logger = new Logger(RoomManager.name);
  private rooms: Map<string, MultiplayerRoom> = new Map();
  private userActiveRoom: Map<string, string> = new Map();
  private onlinePlayers: Map<string, OnlinePlayerPresence> = new Map();

  constructor(
    private readonly typingService: TypingService,
    private readonly racingService: RacingService,
    private readonly redisService: RedisService,
    private readonly aiService: AiService,
  ) {
    this.seedDefaultPublicRooms();
  }

  private async seedDefaultPublicRooms() {
    try {
      const passage = await this.typingService.getRandomPassage('EN');
      const roomId = 'ROOM-NEON-1';
      const content = passage?.content || 'Accelerate through the digital highway of the typing grid at maximum speed.';
      const title = passage?.title || 'Cyber Tarmac Sprint';
      const wordCount = passage?.wordCount || 12;

      this.rooms.set(roomId, {
        roomId,
        name: 'Cyber Tarmac Sprint',
        isPrivate: false,
        hostUserId: 'system_host',
        minPlayers: 3,
        maxPlayers: 7,
        language: 'EN',
        difficulty: 'MEDIUM',
        wordCount,
        trackTheme: 'neon_city',
        state: RoomState.WAITING,
        passage: {
          id: (passage as any)?._id?.toString() || 'pass_default_1',
          title,
          content,
          wordCount,
          charCount: content.length,
        },
        participants: new Map(),
        spectators: new Set(),
        countdownSeconds: 5,
        raceStartedAt: null,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        replaySnapshots: [],
      });
    } catch (err: any) {
      this.logger.warn(`Could not seed default public room: ${err.message}`);
    }
  }

  // ------------------------------------------------------------------
  // Online Presence Registry (Supports real-time player search & invites)
  // ------------------------------------------------------------------
  registerOnlinePlayer(userId: string, username: string, socketId: string) {
    if (!userId || !username) return;
    const existing = this.onlinePlayers.get(userId);
    if (existing) {
      existing.socketIds.add(socketId);
      existing.username = username;
      existing.updatedAt = Date.now();
    } else {
      this.onlinePlayers.set(userId, {
        userId,
        username,
        socketIds: new Set([socketId]),
        status: 'ONLINE',
        updatedAt: Date.now(),
      });
    }
  }

  unregisterOnlineSocket(userId: string, socketId: string) {
    const existing = this.onlinePlayers.get(userId);
    if (!existing) return;
    existing.socketIds.delete(socketId);
    if (existing.socketIds.size === 0) {
      this.onlinePlayers.delete(userId);
    }
  }

  updatePlayerPresence(userId: string, status: 'ONLINE' | 'IN_LOBBY' | 'IN_RACE', roomId?: string) {
    const existing = this.onlinePlayers.get(userId);
    if (existing) {
      existing.status = status;
      existing.currentRoomId = roomId;
      existing.updatedAt = Date.now();
    }
  }

  searchOnlinePlayers(query: string = '', excludeUserId?: string, excludeRoomId?: string) {
    const q = (query || '').trim().toLowerCase();
    const room = excludeRoomId ? this.getRoom(excludeRoomId) : undefined;
    const results: Array<{ userId: string; username: string; status: string; currentRoomId?: string }> = [];

    for (const p of this.onlinePlayers.values()) {
      if (excludeUserId && p.userId === excludeUserId) continue;
      if (room && room.participants.has(p.userId)) continue;
      if (q && !p.username.toLowerCase().includes(q)) continue;
      results.push({
        userId: p.userId,
        username: p.username,
        status: p.status,
        currentRoomId: p.currentRoomId,
      });
    }

    return results.slice(0, 20);
  }

  normalizeRoomCode(roomCode: string): string {
    return (roomCode || '').trim().toUpperCase();
  }

  async createRoom(
    hostUser: { userId: string; username: string; roles: string[] },
    options: {
      name?: string;
      isPrivate?: boolean;
      passcode?: string;
      maxPlayers?: number;
      language?: string;
      difficulty?: string;
      wordCount?: number;
      trackTheme?: string;
    },
  ): Promise<MultiplayerRoom> {
    if (!hostUser || hostUser.roles.includes('GUEST')) {
      throw new ForbiddenException('Guest users cannot create multiplayer rooms. Please log in.');
    }

    // Check if user is already in an active in-progress race
    if (this.userActiveRoom.has(hostUser.userId)) {
      const existingRoomId = this.userActiveRoom.get(hostUser.userId)!;
      const existingRoom = this.rooms.get(existingRoomId);
      const existingParticipant = existingRoom?.participants.get(hostUser.userId);
      if (existingRoom && existingRoom.state === RoomState.IN_PROGRESS && !existingParticipant?.exitedRace) {
        throw new BadRequestException('A player cannot participate in multiple simultaneous active races.');
      }
    }

    const max = options.maxPlayers ?? 7;
    if (max < 3 || max > 7) {
      throw new BadRequestException('Room capacity must be between 3 and 7 players.');
    }

    const language = (options.language || 'EN').toUpperCase();
    const difficulty = (options.difficulty || 'MEDIUM').toUpperCase();
    const requestedWordCount = options.wordCount ? Math.max(15, Math.min(400, Number(options.wordCount))) : undefined;
    const trackTheme = options.trackTheme || 'neon_city';

    let roomId = `ROOM-${Math.floor(1000 + Math.random() * 9000)}`;
    while (this.rooms.has(roomId)) {
      roomId = `ROOM-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const passage = await this.typingService.getRandomPassage(language, options.difficulty, requestedWordCount);
    const content = passage?.content || 'Accelerate through the digital highway of the typing grid at maximum speed.';
    const computedWordCount = passage?.wordCount || content.trim().split(/\s+/).length;

    const room: MultiplayerRoom = {
      roomId,
      name: options.name || `${hostUser.username}'s Contest`,
      isPrivate: !!options.isPrivate,
      passcode: options.passcode,
      hostUserId: hostUser.userId,
      minPlayers: 3,
      maxPlayers: max,
      language,
      difficulty,
      wordCount: computedWordCount,
      trackTheme,
      state: RoomState.WAITING,
      passage: {
        id: (passage as any)?._id?.toString() || 'passage_custom',
        title: passage?.title || `${computedWordCount} Words Contest`,
        content,
        wordCount: computedWordCount,
        charCount: content.length,
      },
      participants: new Map(),
      spectators: new Set(),
      countdownSeconds: 5,
      raceStartedAt: null,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
      replaySnapshots: [],
    };

    this.rooms.set(roomId, room);
    await this.syncRoomToRedis(room);
    return room;
  }

  async updateRoomSettings(
    rawRoomId: string,
    callerUserId: string,
    updates: {
      name?: string;
      maxPlayers?: number;
      language?: string;
      difficulty?: string;
      wordCount?: number;
      trackTheme?: string;
      isPrivate?: boolean;
      regeneratePassage?: boolean;
    },
  ): Promise<MultiplayerRoom> {
    const roomId = this.normalizeRoomCode(rawRoomId);
    const room = await this.getRoomOrHydrate(roomId);
    if (!room) throw new NotFoundException(`Room ${roomId} not found.`);
    if (room.hostUserId !== callerUserId) {
      throw new ForbiddenException('Only the room host can update contest settings.');
    }
    if (room.state !== RoomState.WAITING && room.state !== RoomState.READY) {
      throw new BadRequestException('Cannot edit room settings while a race is in progress.');
    }

    if (updates.name !== undefined && updates.name.trim()) {
      room.name = updates.name.trim();
    }
    if (updates.maxPlayers !== undefined) {
      const m = Number(updates.maxPlayers);
      if (m < room.minPlayers || m > 7) {
        throw new BadRequestException(`Max players must be between ${room.minPlayers} and 7.`);
      }
      if (m < room.participants.size) {
        throw new BadRequestException(`Cannot reduce capacity below current player count (${room.participants.size}).`);
      }
      room.maxPlayers = m;
    }
    if (updates.isPrivate !== undefined) {
      room.isPrivate = !!updates.isPrivate;
    }
    if (updates.trackTheme) {
      room.trackTheme = updates.trackTheme;
    }

    const langChanged = updates.language && updates.language.toUpperCase() !== room.language;
    const diffChanged = updates.difficulty && updates.difficulty.toUpperCase() !== room.difficulty;
    const wcChanged = updates.wordCount && Number(updates.wordCount) !== room.wordCount;

    if (langChanged || diffChanged || wcChanged || updates.regeneratePassage) {
      room.language = (updates.language || room.language).toUpperCase();
      room.difficulty = (updates.difficulty || room.difficulty).toUpperCase();
      room.wordCount = Math.max(15, Math.min(400, Number(updates.wordCount || room.wordCount) || 50));

      const passage = await this.typingService.getRandomPassage(room.language, room.difficulty, room.wordCount);
      const content = passage?.content || room.passage.content;
      room.passage = {
        id: (passage as any)?._id?.toString() || `p_${Date.now()}`,
        title: passage?.title || `${room.wordCount} Words Contest`,
        content,
        wordCount: passage?.wordCount || content.trim().split(/\s+/).length,
        charCount: content.length,
      };
      // Reset ready flags when contest text changes so players verify ready cleanly
      for (const p of room.participants.values()) {
        p.isReady = false;
      }
    }

    await this.syncRoomToRedis(room);
    return room;
  }

  async createOrProvisionHeatRoom(
    roomId: string,
    options: {
      name: string;
      passageId?: string;
      passageContent?: string;
      passageTitle?: string;
      maxPlayers?: number;
      language?: string;
      allowedUserIds?: string[];
    },
  ): Promise<MultiplayerRoom> {
    const existing = await this.getRoomOrHydrate(roomId);
    if (existing) {
      if (options.allowedUserIds && options.allowedUserIds.length > 0) {
        existing.allowedUserIds = options.allowedUserIds;
        await this.syncRoomToRedis(existing);
      }
      return existing;
    }

    let passage = options.passageContent
      ? {
          id: options.passageId || 'passage_event',
          title: options.passageTitle || 'Official Tournament Passage',
          content: options.passageContent,
          wordCount: options.passageContent.trim().split(/\s+/).length,
          charCount: options.passageContent.length,
        }
      : await this.typingService.getRandomPassage(options.language || 'EN');

    const max = options.maxPlayers && options.maxPlayers >= 2 && options.maxPlayers <= 7 ? options.maxPlayers : 7;

    const room: MultiplayerRoom = {
      roomId,
      name: options.name,
      isPrivate: false,
      hostUserId: 'system_tournament',
      minPlayers: 2,
      maxPlayers: max,
      language: (options.language || 'EN').toUpperCase(),
      difficulty: 'ADVANCED',
      wordCount: passage.wordCount,
      trackTheme: 'neon_city',
      allowedUserIds: options.allowedUserIds || [],
      state: RoomState.WAITING,
      passage: {
        id: (passage as any)?._id?.toString() || options.passageId || 'passage_event',
        title: (passage as any)?.title || 'Tournament Sprint',
        content: passage.content,
        wordCount: passage.wordCount,
        charCount: passage.content.length,
      },
      participants: new Map(),
      spectators: new Set(),
      countdownSeconds: 5,
      raceStartedAt: null,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
      replaySnapshots: [],
    };

    this.rooms.set(roomId, room);
    await this.syncRoomToRedis(room);
    return room;
  }

  async getRoomOrHydrate(roomId: string, forceFresh: boolean = false): Promise<MultiplayerRoom | undefined> {
    let room = this.rooms.get(roomId);
    if ((!room || forceFresh) && this.redisService?.get) {
      try {
        const raw = await this.redisService.get(`keyrush:room:${roomId}`);
        if (raw) {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (room) {
            // Update existing in-memory room without breaking object reference
            room.participants = new Map(parsed.participants || []);
            room.spectators = new Set(parsed.spectators || []);
            if (parsed.allowedUserIds) room.allowedUserIds = parsed.allowedUserIds;
          } else {
            room = {
              ...parsed,
              createdAt: new Date(parsed.createdAt || Date.now()),
              expiresAt: new Date(parsed.expiresAt || Date.now() + 3600000),
              participants: new Map(parsed.participants || []),
              spectators: new Set(parsed.spectators || []),
              allowedUserIds: parsed.allowedUserIds || [],
            };
            this.rooms.set(roomId, room);
          }
        }
      } catch (err: any) {
        this.logger.warn(`Could not hydrate room ${roomId} from Redis: ${err.message}`);
      }
    }
    return room;
  }

  async getPublicRooms(): Promise<any[]> {
    const list: any[] = [];
    if (this.redisService?.smembers) {
      try {
        const activeIds = await this.redisService.smembers('keyrush:active_rooms');
        if (Array.isArray(activeIds)) {
          for (const id of activeIds) {
            await this.getRoomOrHydrate(id);
          }
        }
      } catch (e) {}
    }

    for (const [_, room] of this.rooms.entries()) {
      if (!room.isPrivate && room.state !== RoomState.CANCELLED && room.state !== RoomState.EXPIRED) {
        list.push({
          roomId: room.roomId,
          name: room.name,
          hostUserId: room.hostUserId,
          playerCount: room.participants.size,
          minPlayers: room.minPlayers,
          maxPlayers: room.maxPlayers,
          state: room.state,
          language: room.language || (room.passage.title.includes('বাঙলা') ? 'BN' : 'EN'),
          difficulty: room.difficulty || 'MEDIUM',
          wordCount: room.wordCount || room.passage.wordCount,
          trackTheme: room.trackTheme || 'neon_city',
          spectatorCount: room.spectators.size,
        });
      }
    }
    return list;
  }

  getRoom(roomId: string): MultiplayerRoom | undefined {
    const code = this.normalizeRoomCode(roomId);
    return this.rooms.get(code) || this.rooms.get(roomId);
  }

  setAllowedUserIds(roomId: string, userIds: string[]) {
    const room = this.rooms.get(roomId);
    if (room) {
      room.allowedUserIds = userIds;
      this.syncRoomToRedis(room).catch(() => {});
    }
  }

  // Joins a player with boundary enforcement & Redis lock
  async joinRoom(
    rawRoomId: string,
    user: { userId: string; username: string; roles: string[] },
    socketId: string,
    carId: string = 'car_cyber_phantom',
  ): Promise<{ room: MultiplayerRoom; participant: RoomParticipant }> {
    if (!user || user.roles.includes('GUEST')) {
      throw new ForbiddenException('Guest users cannot enter multiplayer rooms. Please register or log in.');
    }

    const roomId = this.normalizeRoomCode(rawRoomId);
    let room = (await this.getRoomOrHydrate(roomId)) || (await this.getRoomOrHydrate(rawRoomId));
    if (!room) {
      throw new NotFoundException(`Room ${rawRoomId} not found.`);
    }

    // Strict Tournament Heat Player Isolation
    if (room.allowedUserIds && room.allowedUserIds.length > 0) {
      const isAllowed = room.allowedUserIds.some((id) => id.toString() === user.userId.toString());
      if (!isAllowed) {
        throw new ForbiddenException(
          'You are not assigned to this tournament heat. Each player can join their own heat only.',
        );
      }
    }

    // Check existing participant FIRST (supports returning from Result Page / mid-game lobby return / reconnect)
    if (room.participants.has(user.userId)) {
      const existing = room.participants.get(user.userId)!;
      existing.socketId = socketId;
      existing.disconnectedAt = null;
      if (carId) existing.carId = carId;
      if (room.state === RoomState.FINISHED && (!room.allowedUserIds || room.allowedUserIds.length === 0)) {
        this.resetRoomForNextContest(room);
      }
      this.updatePlayerPresence(user.userId, room.state === RoomState.IN_PROGRESS && !existing.exitedRace ? 'IN_RACE' : 'IN_LOBBY', room.roomId);
      await this.syncRoomToRedis(room);
      return { room, participant: existing };
    }

    if (room.state === RoomState.FINISHED && (!room.allowedUserIds || room.allowedUserIds.length === 0)) {
      this.resetRoomForNextContest(room);
    }

    if (room.state !== RoomState.WAITING && room.state !== RoomState.READY) {
      throw new BadRequestException('Cannot join: Race is already in progress or has concluded.');
    }

    // Multi-room check
    const activeRoomId = (this.redisService?.get ? await this.redisService.get(`keyrush:lock:user:${user.userId}`) : null) || this.userActiveRoom.get(user.userId);
    if (activeRoomId && activeRoomId !== room.roomId) {
      const activeRoom = await this.getRoomOrHydrate(activeRoomId);
      const existingPart = activeRoom?.participants.get(user.userId);
      if (activeRoom && (activeRoom.state === RoomState.IN_PROGRESS || activeRoom.state === RoomState.COUNTDOWN) && !existingPart?.exitedRace) {
        throw new BadRequestException('Player is already in an active race in another room.');
      }
    }

    // Strict capacity check
    if (room.participants.size >= room.maxPlayers) {
      throw new BadRequestException(`Room has reached maximum capacity of ${room.maxPlayers} players.`);
    }

    // Distributed room lock to prevent concurrent overflow past max capacity
    const lockKey = `keyrush:lock:room:${room.roomId}`;
    if (this.redisService?.acquireLock) {
      const locked = await this.redisService.acquireLock(lockKey, 3000);
      if (!locked && process.env.NODE_ENV === 'production') {
        throw new BadRequestException('Could not acquire room lock. Please try again.');
      }
    }

    try {
      // Re-hydrate within lock to get fresh participants from other instances
      const freshRoom = await this.getRoomOrHydrate(room.roomId, true);
      if (freshRoom) room = freshRoom;

      if (room.participants.size >= room.maxPlayers) {
        throw new BadRequestException(`Room has reached maximum capacity of ${room.maxPlayers} players.`);
      }

      const reconnectToken = crypto.randomBytes(16).toString('hex');
      const participant: RoomParticipant = {
        userId: user.userId,
        username: user.username,
        socketId,
        isGuest: false,
        isReady: false,
        carId,
        joinedAt: new Date(),
        reconnectToken,
        typedIndex: 0,
        errorCount: 0,
        rawInputCount: 0,
        streak: 0,
        nitroActive: false,
        nitroEndsAt: 0,
        progressPercent: 0,
        netWpm: 0,
        rawWpm: 0,
        accuracy: 100,
        speed: 0,
        rankPosition: 0,
        finished: false,
        finishTimeMs: 0,
        disconnectedAt: null,
        isFlaggedSuspicious: false,
        suspicionReason: '',
        lastWpm: 0,
        lastUpdateTimestamp: Date.now(),
        lastSequenceNumber: 0,
        exitedRace: false,
      };

      room.participants.set(user.userId, participant);
      this.userActiveRoom.set(user.userId, room.roomId);
      this.updatePlayerPresence(user.userId, 'IN_LOBBY', room.roomId);

      // Redis active player lock (10 minutes TTL)
      await this.redisService.set(`keyrush:lock:user:${user.userId}`, room.roomId, 600);
      await this.syncRoomToRedis(room);

      return { room, participant };
    } finally {
      await this.redisService.releaseLock(lockKey);
    }
  }

  /**
   * Resets a finished contest room back to WAITING state while keeping all participants
   * inside the room so they can play multiple contests sequentially.
   */
  resetRoomForNextContest(room: MultiplayerRoom) {
    room.state = RoomState.WAITING;
    room.raceStartedAt = null;
    room.countdownSeconds = 5;
    room.replaySnapshots = [];

    for (const p of room.participants.values()) {
      p.isReady = false;
      p.typedIndex = 0;
      p.errorCount = 0;
      p.rawInputCount = 0;
      p.streak = 0;
      p.nitroActive = false;
      p.nitroEndsAt = 0;
      p.progressPercent = 0;
      p.netWpm = 0;
      p.rawWpm = 0;
      p.accuracy = 100;
      p.speed = 0;
      p.rankPosition = 0;
      p.finished = false;
      p.finishTimeMs = 0;
      p.lastWpm = 0;
      p.lastSequenceNumber = 0;
      p.exitedRace = false;
      this.updatePlayerPresence(p.userId, 'IN_LOBBY', room.roomId);
    }
  }

  /**
   * Mid-game exit: returns player to the room lobby WITHOUT leaving/removing them from the room.
   */
  exitActiveRaceToRoom(rawRoomId: string, userId: string): {
    room: MultiplayerRoom;
    participant: RoomParticipant;
    raceFinished: boolean;
    podium?: RaceFinisherResult[];
  } {
    const roomId = this.normalizeRoomCode(rawRoomId);
    const room = this.rooms.get(roomId) || this.rooms.get(rawRoomId);
    if (!room) throw new NotFoundException('Room not found');

    const p = room.participants.get(userId);
    if (!p) throw new NotFoundException('Participant not found in room');

    p.exitedRace = true;
    p.speed = 0;
    p.isReady = false;
    this.updatePlayerPresence(userId, 'IN_LOBBY', room.roomId);

    // Check if remaining active racers are all finished
    const activeRacers = Array.from(room.participants.values()).filter((part) => !part.exitedRace);
    const anyFinished = activeRacers.some((part) => part.finished);
    const allRemainingFinished = activeRacers.length > 0 && activeRacers.every((part) => part.finished);

    let raceFinished = false;
    let podium: RaceFinisherResult[] | undefined;

    if (room.state === RoomState.IN_PROGRESS && allRemainingFinished && anyFinished) {
      raceFinished = true;
      room.state = RoomState.FINISHED;
      podium = this.buildStandingsSnapshot(room);
      room.lastRaceResults = {
        finishedAt: Date.now(),
        passageTitle: room.passage.title,
        raceInProgress: false,
        results: podium,
      };
      this.persistFinishedRace(room);
    } else if (room.state === RoomState.IN_PROGRESS && activeRacers.length === 0) {
      // Every participant exited mid-race -> reset room cleanly to WAITING
      this.resetRoomForNextContest(room);
    }

    this.syncRoomToRedis(room).catch(() => {});
    return { room, participant: p, raceFinished, podium };
  }

  buildStandingsSnapshot(room: MultiplayerRoom): RaceFinisherResult[] {
    const sorted = Array.from(room.participants.values()).sort((a, b) => {
      if (a.finished && b.finished) return a.finishTimeMs - b.finishTimeMs;
      if (a.finished) return -1;
      if (b.finished) return 1;
      if (a.exitedRace && !b.exitedRace) return 1;
      if (!a.exitedRace && b.exitedRace) return -1;
      return b.progressPercent - a.progressPercent;
    });

    return sorted.map((p, idx) => ({
      userId: p.userId,
      username: p.username,
      carId: p.carId,
      rankPosition: p.rankPosition || idx + 1,
      netWpm: p.netWpm,
      rawWpm: p.rawWpm,
      accuracy: p.accuracy,
      errorCount: p.errorCount,
      finishTimeMs: p.finishTimeMs,
      finished: p.finished,
      exitedRace: p.exitedRace,
    }));
  }

  getRoomResults(rawRoomId: string) {
    const room = this.getRoom(rawRoomId);
    if (!room) throw new NotFoundException('Room not found');
    const liveResults = this.buildStandingsSnapshot(room);
    return {
      roomId: room.roomId,
      roomName: room.name,
      state: room.state,
      language: room.language || 'EN',
      passageTitle: room.passage?.title || 'Contest Track',
      raceInProgress: room.state === RoomState.IN_PROGRESS,
      results: room.state === RoomState.IN_PROGRESS ? liveResults : (room.lastRaceResults?.results || liveResults),
    };
  }

  async syncRoomToRedis(room: MultiplayerRoom) {
    if (!this.redisService?.set) return;
    try {
      const serializableRoom = {
        roomId: room.roomId,
        name: room.name,
        isPrivate: room.isPrivate,
        passcode: room.passcode,
        hostUserId: room.hostUserId,
        minPlayers: room.minPlayers,
        maxPlayers: room.maxPlayers,
        language: room.language || 'EN',
        difficulty: room.difficulty || 'MEDIUM',
        wordCount: room.wordCount || room.passage?.wordCount || 50,
        trackTheme: room.trackTheme || 'neon_city',
        allowedUserIds: room.allowedUserIds || [],
        state: room.state,
        passage: room.passage,
        participants: Array.from(room.participants.entries()),
        spectators: Array.from(room.spectators),
        countdownSeconds: room.countdownSeconds,
        raceStartedAt: room.raceStartedAt,
        createdAt: room.createdAt,
        expiresAt: room.expiresAt,
        replaySnapshots: room.replaySnapshots,
        lastRaceResults: room.lastRaceResults,
      };
      await this.redisService.set(`keyrush:room:${room.roomId}`, JSON.stringify(serializableRoom), 3600);
      if (this.redisService?.sadd) {
        await this.redisService.sadd('keyrush:active_rooms', room.roomId);
      }
    } catch (e: any) {
      this.logger.warn(`Could not sync room ${room.roomId} to Redis: ${e.message}`);
    }
  }

  // Handle Spectators (Observer pattern)
  addSpectator(roomId: string, socketId: string): MultiplayerRoom {
    const room = this.rooms.get(roomId);
    if (!room) throw new NotFoundException('Room not found');
    room.spectators.add(socketId);
    return room;
  }

  removeSpectator(roomId: string, socketId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.spectators.delete(socketId);
    }
  }

  leaveRoom(roomId: string, userId: string): { room: MultiplayerRoom; remainingCount: number } {
    const code = this.normalizeRoomCode(roomId);
    const room = this.rooms.get(code) || this.rooms.get(roomId);
    if (!room) throw new NotFoundException('Room not found');

    room.participants.delete(userId);
    this.userActiveRoom.delete(userId);
    this.updatePlayerPresence(userId, 'ONLINE', undefined);
    this.redisService.del(`keyrush:lock:user:${userId}`).catch(() => { });

    if (room.hostUserId === userId && room.participants.size > 0) {
      const nextUser = room.participants.keys().next().value;
      if (nextUser) room.hostUserId = nextUser;
    }

    if (room.participants.size < room.minPlayers && room.state === RoomState.COUNTDOWN) {
      room.state = RoomState.WAITING;
      room.countdownSeconds = 5;
    }

    this.syncRoomToRedis(room).catch(() => {});
    return { room, remainingCount: room.participants.size };
  }

  // Disconnect Grace Period (15s)
  markPlayerDisconnected(roomId: string, userId: string): RoomParticipant | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const p = room.participants.get(userId);
    if (!p) return null;

    p.disconnectedAt = new Date();
    return p;
  }

  async reconnectPlayer(
    roomId: string,
    userId: string,
    reconnectToken: string,
    newSocketId: string,
  ): Promise<{ room: MultiplayerRoom; participant: RoomParticipant }> {
    let room = await this.getRoomOrHydrate(roomId, true);
    if (!room) throw new NotFoundException('Room not found');
    const p = room.participants.get(userId);
    if (!p) throw new NotFoundException('Player not in room');

    if (p.reconnectToken !== reconnectToken) {
      throw new ForbiddenException('Invalid reconnection token');
    }

    p.socketId = newSocketId;
    p.disconnectedAt = null;
    await this.syncRoomToRedis(room);
    return { room, participant: p };
  }

  setPlayerReady(roomId: string, userId: string, isReady: boolean, carId?: string): { room: MultiplayerRoom; canStart: boolean } {
    const code = this.normalizeRoomCode(roomId);
    const room = this.rooms.get(code) || this.rooms.get(roomId);
    if (!room) throw new NotFoundException('Room not found');

    const participant = room.participants.get(userId);
    if (!participant) throw new NotFoundException('Participant not found in room');

    participant.isReady = isReady;
    if (carId) participant.carId = carId;

    const participantCount = room.participants.size;
    const allReady = Array.from(room.participants.values()).every(p => p.isReady);
    const canStart = participantCount >= room.minPlayers && participantCount <= room.maxPlayers && allReady;

    this.syncRoomToRedis(room).catch(() => {});
    return { room, canStart };
  }

  // Server-Authoritative Keystroke Update with Anti-Cheat Telemetry
  updatePlayerTyping(
    roomId: string,
    userId: string,
    telemetry: {
      textBuffer?: string;
      typedIndex?: number;
      errorCount?: number;
      rawInputCount?: number;
      sequenceNumber?: number;
      clientTimestamp?: number;
    },
  ): { participant: RoomParticipant; raceFinished: boolean } {
    const room = this.rooms.get(roomId);
    if (!room || room.state !== RoomState.IN_PROGRESS) {
      return { participant: null as any, raceFinished: false };
    }

    const p = room.participants.get(userId);
    if (!p || p.finished) {
      return { participant: p || (null as any), raceFinished: false };
    }

    // Sequence Monotonicity & Replay Protection
    if (telemetry.sequenceNumber !== undefined) {
      if (p.lastSequenceNumber !== undefined && telemetry.sequenceNumber <= p.lastSequenceNumber) {
        // Replayed packet or out-of-order drop: ignore duplicate
        return { participant: p, raceFinished: false };
      }
      p.lastSequenceNumber = telemetry.sequenceNumber;
    }

    const now = Date.now();
    const elapsedSeconds = room.raceStartedAt ? Math.max((now - room.raceStartedAt) / 1000, 0.5) : 0.5;

    const expectedText = (room.passage.content || '').normalize('NFC');
    const passageLength = expectedText.length;

    let correctChars = 0;
    let errors = 0;
    let rawInputs = 0;

    if (telemetry.textBuffer !== undefined) {
      // -------------------------------------------------------------
      // Server-Authoritative Character Matching against Official Passage
      // -------------------------------------------------------------
      const submitted = (telemetry.textBuffer || '').normalize('NFC');
      const minLen = Math.min(submitted.length, passageLength);

      for (let i = 0; i < minLen; i++) {
        if (submitted[i] === expectedText[i]) {
          correctChars++;
        } else {
          break; // First character divergence halts valid progression
        }
      }

      errors = Math.max(0, submitted.length - correctChars);
      rawInputs = Math.max(p.rawInputCount, submitted.length);
    } else {
      // If client attempts to advance without providing textBuffer,
      // strictly do NOT trust forged forward progress!
      correctChars = p.typedIndex;
      errors = p.errorCount;
      rawInputs = p.rawInputCount;
    }

    const indexAdvance = correctChars - p.typedIndex;
    if (indexAdvance > 0 && errors === 0) {
      p.streak += indexAdvance;
      if (p.streak >= 25 && !p.nitroActive) {
        p.nitroActive = true;
        p.nitroEndsAt = now + 3000;
      }
    } else if (errors > 0) {
      p.streak = 0;
    }

    if (p.nitroActive && now > p.nitroEndsAt) {
      p.nitroActive = false;
    }

    // Calculations computed 100% on the server
    const metrics = this.typingService.calculateMetrics(rawInputs, correctChars, elapsedSeconds);
    const speed = this.racingService.calculateVehicleSpeed(metrics.netWpm, metrics.accuracy, p.nitroActive);
    const progressPercent = Number(((correctChars / passageLength) * 100).toFixed(1));

    // Anti-Cheat Anomaly Check (Cadence & Acceleration)
    const timeDeltaSeconds = Math.max((now - p.lastUpdateTimestamp) / 1000, 0.05);
    const wpmDelta = Math.abs(metrics.netWpm - p.lastWpm) / timeDeltaSeconds;
    const anomaly = this.aiService.analyzeTelemetryAnomaly({
      rawWpm: metrics.rawWpm,
      netWpm: metrics.netWpm,
      accuracy: metrics.accuracy,
      wpmDelta,
    });

    if (anomaly.isSuspicious && !p.isFlaggedSuspicious) {
      p.isFlaggedSuspicious = true;
      p.suspicionReason = anomaly.reason;
      this.logger.warn(`[Anti-Cheat Flag] User ${p.username} in room ${roomId}: ${anomaly.reason}`);
    }

    p.lastWpm = metrics.netWpm;
    p.lastUpdateTimestamp = now;

    p.typedIndex = correctChars;
    p.errorCount = errors;
    p.rawInputCount = rawInputs;
    p.rawWpm = metrics.rawWpm;
    p.netWpm = metrics.netWpm;
    p.accuracy = metrics.accuracy;
    p.speed = speed;
    p.progressPercent = Math.min(progressPercent, 100);

    // Only allow finishing if ALL characters match the official passage
    let justFinished = false;
    if (correctChars >= passageLength && !p.finished) {
      p.finished = true;
      p.speed = 0;
      p.finishTimeMs = now - (room.raceStartedAt || now);
      p.progressPercent = 100;
      justFinished = true;
    }

    // Rank positions
    const sorted = Array.from(room.participants.values()).sort((a, b) => {
      if (a.finished && b.finished) return a.finishTimeMs - b.finishTimeMs;
      if (a.finished) return -1;
      if (b.finished) return 1;
      if (a.exitedRace && !b.exitedRace) return 1;
      if (!a.exitedRace && b.exitedRace) return -1;
      return b.progressPercent - a.progressPercent;
    });

    sorted.forEach((participant, idx) => {
      participant.rankPosition = idx + 1;
    });

    // Record periodic replay snapshot (1 per second max)
    const timeMs = room.raceStartedAt ? now - room.raceStartedAt : 0;
    const lastSnapshot = room.replaySnapshots[room.replaySnapshots.length - 1];
    if (!lastSnapshot || timeMs - lastSnapshot.timeMs >= 800) {
      room.replaySnapshots.push({
        timeMs,
        positions: Array.from(room.participants.values()).map(part => ({
          userId: part.userId,
          progress: part.progressPercent,
          wpm: part.netWpm,
          speed: part.speed,
        })),
      });
    }

    const activeRacers = Array.from(room.participants.values()).filter(part => !part.exitedRace);
    const allFinished = activeRacers.length > 0 && activeRacers.every(part => part.finished);

    if (justFinished || allFinished) {
      const snapshot = this.buildStandingsSnapshot(room);
      room.lastRaceResults = {
        finishedAt: now,
        passageTitle: room.passage.title,
        raceInProgress: !allFinished,
        results: snapshot,
      };
    }

    if (allFinished) {
      room.state = RoomState.FINISHED;
      this.persistFinishedRace(room);
    }

    this.syncRoomToRedis(room).catch(() => {});
    return { participant: p, raceFinished: allFinished };
  }

  // Persists finished race to MongoDB
  private async persistFinishedRace(room: MultiplayerRoom) {
    try {
      const participants = Array.from(room.participants.values()).map(p => ({
        userId: p.userId,
        username: p.username,
        carId: p.carId,
        rankPosition: p.rankPosition,
        netWpm: p.netWpm,
        rawWpm: p.rawWpm,
        accuracy: p.accuracy,
        finishTimeMs: p.finishTimeMs,
        isFlaggedSuspicious: p.isFlaggedSuspicious,
        suspicionReason: p.suspicionReason,
      }));

      const winner = participants.find(p => p.rankPosition === 1);

      await this.racingService.persistRaceResult({
        roomId: room.roomId,
        passageId: room.passage.id,
        passageTitle: room.passage.title,
        language: room.passage.title.includes('বাঙলা') ? 'BN' : 'EN',
        participants,
        winnerUserId: winner?.userId,
        raceStartedAt: room.raceStartedAt || Date.now(),
        raceFinishedAt: Date.now(),
        replaySnapshots: room.replaySnapshots,
      });

      // Release player locks and active room index
      if (this.redisService?.srem) {
        this.redisService.srem('keyrush:active_rooms', room.roomId).catch(() => {});
      }
      for (const p of participants) {
        this.userActiveRoom.delete(p.userId);
        this.redisService.del(`keyrush:lock:user:${p.userId}`).catch(() => { });
      }
    } catch (err: any) {
      this.logger.error(`Error saving finished race ${room.roomId}: ${err.message}`);
    }
  }
}
