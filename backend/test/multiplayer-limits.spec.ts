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

  it('PRIVACY: Outsider cannot list other users created or running rooms; creator and joined participant see only their own', async () => {
    const creator = createMockPlayer('user_a', 'CreatorA');
    const joiner = createMockPlayer('user_b', 'JoinerB');
    const outsider = createMockPlayer('user_c', 'OutsiderC');

    const room = await roomManager.createRoom(creator, { name: 'Secret Contest', maxPlayers: 5 });
    await roomManager.joinRoom(room.roomId, joiner, 'sock_b');

    const outsiderList = await roomManager.getMyRooms(outsider.userId);
    expect(outsiderList).toHaveLength(0);

    const creatorList = await roomManager.getMyRooms(creator.userId);
    expect(creatorList).toHaveLength(1);
    expect(creatorList[0].canDelete).toBe(true);

    const joinerList = await roomManager.getMyRooms(joiner.userId);
    expect(joinerList).toHaveLength(1);
    expect(joinerList[0].canDelete).toBe(false);
    expect(joinerList[0].isJoined).toBe(true);
  });

  it('QUOTA: User can create at most 2 rooms per 15 hours (even if deleting one); 3rd creation is rejected', async () => {
    const user = createMockPlayer('quota_user', 'QuotaHost');
    const r1 = await roomManager.createRoom(user, { name: 'Contest 1' });
    const r2 = await roomManager.createRoom(user, { name: 'Contest 2' });

    const quotaAfter2 = await roomManager.getRoomCreationQuota(user.userId);
    expect(quotaAfter2.remaining).toBe(0);
    expect(quotaAfter2.usedInWindow).toBe(2);

    // Deleting r1 removes room but does not reset the 15-hour quota
    await roomManager.deleteRoom(r1.roomId, user.userId);

    await expect(
      roomManager.createRoom(user, { name: 'Contest 3' }),
    ).rejects.toThrow(BadRequestException);

    expect(roomManager.getRoom(r2.roomId)).toBeDefined();
  });

  it('SECURITY: Only creator can permanently delete room from DB, Redis, and memory', async () => {
    const deleteOneMock = jest.fn().mockResolvedValue({ deletedCount: 1 });
    const contestRoomMock: any = {
      findOneAndUpdate: jest.fn().mockResolvedValue({}),
      deleteOne: deleteOneMock,
      findOne: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(null) }),
      find: jest.fn().mockReturnValue({ sort: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue([]) }) }),
      exists: jest.fn().mockResolvedValue(null),
    };
    const dbBackedManager = new RoomManager(typingService, racingService, redisService, aiService, contestRoomMock);

    const creator = createMockPlayer('host_del', 'Creator');
    const intruder = createMockPlayer('other_user', 'Intruder');
    const room = await dbBackedManager.createRoom(creator, { name: 'Owned Room' });

    await expect(
      dbBackedManager.deleteRoom(room.roomId, intruder.userId),
    ).rejects.toThrow(ForbiddenException);
    expect(deleteOneMock).not.toHaveBeenCalled();

    const result = await dbBackedManager.deleteRoom(room.roomId, creator.userId);
    expect(result.deleted).toBe(true);
    expect(deleteOneMock).toHaveBeenCalledWith({ roomId: room.roomId });
    expect(redisService.del).toHaveBeenCalledWith(`keyrush:room:${room.roomId}`);
    expect(redisService.srem).toHaveBeenCalledWith('keyrush:active_rooms', room.roomId);
    expect(dbBackedManager.getRoom(room.roomId)).toBeUndefined();
  });

  it('SINGLE-ROOM LOCK: Player joined in one room cannot join another until explicitly leaving', async () => {
    const host1 = createMockPlayer('h1', 'Host1');
    const host2 = createMockPlayer('h2', 'Host2');
    const player = createMockPlayer('solo_id', 'SoloPlayer');

    const room1 = await roomManager.createRoom(host1, { name: 'Room One' });
    const room2 = await roomManager.createRoom(host2, { name: 'Room Two' });

    await roomManager.joinRoom(room1.roomId, player, 'sock_1');

    // Even in WAITING state, joining a 2nd room must be blocked
    await expect(
      roomManager.joinRoom(room2.roomId, player, 'sock_2'),
    ).rejects.toThrow(BadRequestException);

    // Leave room 1 -> now joining room 2 succeeds
    roomManager.leaveRoom(room1.roomId, player.userId);
    const { room: joined2 } = await roomManager.joinRoom(room2.roomId, player, 'sock_2');
    expect(joined2.roomId).toBe(room2.roomId);
  });
});
