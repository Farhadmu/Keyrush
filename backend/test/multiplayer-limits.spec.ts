import { RoomManager, RoomState } from '../src/multiplayer/room.manager';
import { TypingService } from '../src/typing/typing.service';
import { RacingService } from '../src/racing/racing.service';
import { ForbiddenException, BadRequestException } from '@nestjs/common';

describe('Absolute Game Rule 3.1: Multiplayer Contest Room Limits (3-7 Players)', () => {
  let roomManager: RoomManager;
  let typingService: TypingService;
  let racingService: RacingService;
  let redisService: any;
  let aiService: any;

  beforeEach(() => {
    // Mock typing service and racing service without external DB dependency
    typingService = new TypingService(
      {
        countDocuments: jest.fn().mockResolvedValue(1),
        findOne: jest.fn().mockReturnValue({
          skip: jest.fn().mockResolvedValue({
            title: 'Quantum Sprint',
            content: 'Testing typing racing mechanics with high precision.',
            wordCount: 7,
          }),
        }),
      } as any,
      {} as any,
      {} as any,
    );

    racingService = new RacingService({} as any, {} as any);
    redisService = {
      set: jest.fn().mockResolvedValue(undefined),
      get: jest.fn().mockResolvedValue(null),
      del: jest.fn().mockResolvedValue(undefined),
      acquireLock: jest.fn().mockResolvedValue(true),
      releaseLock: jest.fn().mockResolvedValue(true),
      sadd: jest.fn().mockResolvedValue(1),
      srem: jest.fn().mockResolvedValue(1),
    };
    aiService = {
      analyzeTelemetryAnomaly: jest.fn().mockReturnValue({ isSuspicious: false }),
    };

    roomManager = new RoomManager(typingService, racingService, redisService, aiService);
  });

  const createMockPlayer = (id: string, username: string, isGuest: boolean = false) => ({
    userId: id,
    username,
    roles: isGuest ? ['GUEST'] : ['PLAYER'],
  });

  it('RULE 3.1: Guest user cannot create or join multiplayer room (must be rejected)', async () => {
    const guestUser = createMockPlayer('guest_1', 'GuestRacer', true);

    await expect(
      roomManager.createRoom(guestUser, { name: 'Guest Room' }),
    ).rejects.toThrow(ForbiddenException);

    const host = createMockPlayer('player_host', 'HostRacer');
    const room = await roomManager.createRoom(host, { maxPlayers: 7 });

    await expect(
      roomManager.joinRoom(room.roomId, guestUser, 'socket_guest'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('RULE 3.1: Race CANNOT start with fewer than 3 players (must require minimum 3 players)', async () => {
    const p1 = createMockPlayer('player_1', 'RacerOne');
    const p2 = createMockPlayer('player_2', 'RacerTwo');
    const room = await roomManager.createRoom(p1, { maxPlayers: 7 });

    await roomManager.joinRoom(room.roomId, p1, 'socket_1');
    const res1 = roomManager.setPlayerReady(room.roomId, p1.userId, true);
    expect(res1.canStart).toBe(false);

    await roomManager.joinRoom(room.roomId, p2, 'socket_2');
    const res2 = roomManager.setPlayerReady(room.roomId, p2.userId, true);
    expect(res2.canStart).toBe(false);
    expect(res2.room.state).toBe(RoomState.WAITING);
  });

  it('RULE 3.1: 3 players is valid and race CAN start when all 3 players are ready', async () => {
    const p1 = createMockPlayer('player_1', 'RacerOne');
    const p2 = createMockPlayer('player_2', 'RacerTwo');
    const p3 = createMockPlayer('player_3', 'RacerThree');

    const room = await roomManager.createRoom(p1, { maxPlayers: 7 });
    await roomManager.joinRoom(room.roomId, p1, 'socket_1');
    await roomManager.joinRoom(room.roomId, p2, 'socket_2');
    await roomManager.joinRoom(room.roomId, p3, 'socket_3');

    roomManager.setPlayerReady(room.roomId, p1.userId, true);
    roomManager.setPlayerReady(room.roomId, p2.userId, true);
    const readyResult = roomManager.setPlayerReady(room.roomId, p3.userId, true);

    expect(readyResult.canStart).toBe(true);
    expect(readyResult.room.participants.size).toBe(3);
  });

  it('RULE 3.2: Mid-game exit returns player to Room Lobby without removing them from room', async () => {
    const p1 = createMockPlayer('player_1', 'RacerOne');
    const p2 = createMockPlayer('player_2', 'RacerTwo');
    const p3 = createMockPlayer('player_3', 'RacerThree');

    const room = await roomManager.createRoom(p1, { maxPlayers: 7 });
    await roomManager.joinRoom(room.roomId, p1, 'socket_1');
    await roomManager.joinRoom(room.roomId, p2, 'socket_2');
    await roomManager.joinRoom(room.roomId, p3, 'socket_3');

    room.state = RoomState.IN_PROGRESS;
    room.raceStartedAt = Date.now();

    const exitRes = roomManager.exitActiveRaceToRoom(room.roomId, p1.userId);
    expect(exitRes.participant.exitedRace).toBe(true);
    expect(room.participants.has(p1.userId)).toBe(true);
    expect(room.participants.size).toBe(3);
  });

  it('RULE 3.1: Room accepts exactly up to 7 players', async () => {
    const host = createMockPlayer('player_1', 'Racer1');
    const room = await roomManager.createRoom(host, { maxPlayers: 7 });

    await roomManager.joinRoom(room.roomId, host, 'socket_1');

    for (let i = 2; i <= 7; i++) {
      const p = createMockPlayer(`player_${i}`, `Racer${i}`);
      const { room: updatedRoom } = await roomManager.joinRoom(room.roomId, p, `socket_${i}`);
      expect(updatedRoom.participants.size).toBe(i);
    }

    expect(room.participants.size).toBe(7);
  });

  it('RULE 3.1: 8th player MUST be strictly rejected (ROOM_CAPACITY_EXCEEDED)', async () => {
    const host = createMockPlayer('player_1', 'Racer1');
    const room = await roomManager.createRoom(host, { maxPlayers: 7 });

    await roomManager.joinRoom(room.roomId, host, 'socket_1');

    for (let i = 2; i <= 7; i++) {
      const p = createMockPlayer(`player_${i}`, `Racer${i}`);
      await roomManager.joinRoom(room.roomId, p, `socket_${i}`);
    }

    expect(room.participants.size).toBe(7);

    const player8 = createMockPlayer('player_8', 'Racer8');
    await expect(
      roomManager.joinRoom(room.roomId, player8, 'socket_8'),
    ).rejects.toThrow(BadRequestException);
  });

  it('RULE 3.1: Duplicate player cannot join same room under multiple sockets', async () => {
    const host = createMockPlayer('player_1', 'Racer1');
    const room = await roomManager.createRoom(host, { maxPlayers: 7 });

    await roomManager.joinRoom(room.roomId, host, 'socket_orig');
    expect(room.participants.size).toBe(1);

    // Reconnecting with new socket should update socket without increasing count
    const { participant } = await roomManager.joinRoom(room.roomId, host, 'socket_reconnected');
    expect(room.participants.size).toBe(1);
    expect(participant.socketId).toBe('socket_reconnected');
  });
});
