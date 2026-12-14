import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ForbiddenException,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { RoomManager } from './room.manager';
import { MultiplayerGateway } from './multiplayer.gateway';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { normalizeRole } from '../auth/roles.enum';

@Controller('multiplayer')
export class MultiplayerController {
  constructor(
    private readonly roomManager: RoomManager,
    @Optional() private readonly gateway?: MultiplayerGateway,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('rooms')
  getMyRooms(@CurrentUser('userId') userId: string) {
    return this.roomManager.getMyRooms(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('quota')
  getRoomCreationQuota(@CurrentUser('userId') userId: string) {
    return this.roomManager.getRoomCreationQuota(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('online-players')
  searchOnlinePlayers(
    @CurrentUser('userId') userId: string,
    @Query('q') query?: string,
    @Query('roomId') roomId?: string,
  ) {
    return this.roomManager.searchOnlinePlayers(query || '', userId, roomId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('rooms/:id')
  async getRoom(@Param('id') id: string, @CurrentUser() user: any) {
    const code = this.roomManager.normalizeRoomCode(id);
    const room = (await this.roomManager.getRoomOrHydrate(code)) || this.roomManager.getRoom(id);
    if (!room) throw new NotFoundException(`Room ${code} not found.`);

    const isAdmin = (user?.roles || []).some((r: string) => normalizeRole(r) === 'ADMIN');
    const isCreator = (room.creatorUserId || room.hostUserId) === user.userId;
    const isParticipant = room.participants.has(user.userId);
    if (!isCreator && !isParticipant && !isAdmin) {
      throw new ForbiddenException('Access denied. Join this contest directly using its Room Code.');
    }

    return {
      roomId: room.roomId,
      name: room.name,
      creatorUserId: room.creatorUserId || room.hostUserId,
      hostUserId: room.hostUserId,
      isCreator,
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      isPrivate: room.isPrivate,
      language: room.language || 'EN',
      difficulty: room.difficulty || 'MEDIUM',
      wordCount: room.wordCount || room.passage?.wordCount || 50,
      trackTheme: room.trackTheme || 'mountain_peak',
      state: room.state,
      playerCount: room.participants.size,
      participants: Array.from(room.participants.values()).map(p => ({
        userId: p.userId,
        username: p.username,
        carId: p.carId,
        isReady: p.isReady,
        finished: p.finished,
        exitedRace: p.exitedRace,
      })),
      passage: room.passage,
      lastRaceResults: room.lastRaceResults || null,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('rooms/:id/results')
  async getRoomResults(@Param('id') id: string, @CurrentUser() user: any) {
    const code = this.roomManager.normalizeRoomCode(id);
    const room = (await this.roomManager.getRoomOrHydrate(code)) || this.roomManager.getRoom(id);
    if (!room) throw new NotFoundException(`Room ${code} not found.`);

    const isAdmin = (user?.roles || []).some((r: string) => normalizeRole(r) === 'ADMIN');
    const isCreator = (room.creatorUserId || room.hostUserId) === user.userId;
    const isParticipant = room.participants.has(user.userId);
    if (!isCreator && !isParticipant && !isAdmin) {
      throw new ForbiddenException('Only participants or the room creator can inspect race results.');
    }

    return this.roomManager.getRoomResults(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('rooms')
  async createRoom(
    @CurrentUser() user: any,
    @Body()
    body: {
      name?: string;
      isPrivate?: boolean;
      passcode?: string;
      maxPlayers?: number;
      language?: string;
      difficulty?: string;
      wordCount?: number;
      trackTheme?: string;
      customPassageContent?: string;
    },
  ) {
    const room = await this.roomManager.createRoom(
      { userId: user.userId, username: user.username, roles: user.roles },
      body,
    );
    const quota = await this.roomManager.getRoomCreationQuota(user.userId);
    return {
      success: true,
      roomId: room.roomId,
      name: room.name,
      creatorUserId: room.creatorUserId,
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      language: room.language,
      difficulty: room.difficulty,
      wordCount: room.wordCount,
      trackTheme: room.trackTheme,
      state: room.state,
      quota,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('rooms/:id/leave')
  async leaveRoomHttp(@Param('id') id: string, @CurrentUser() user: any) {
    const { room, remainingCount } = this.roomManager.leaveRoom(id, user.userId);
    this.gateway?.notifyPlayerLeft(room.roomId, user.userId, user.username, remainingCount);
    return { success: true, roomId: room.roomId, remainingCount };
  }

  @UseGuards(JwtAuthGuard)
  @Delete('rooms/:id')
  async deleteRoom(@Param('id') id: string, @CurrentUser() user: any) {
    const res = await this.roomManager.deleteRoom(id, user.userId);
    this.gateway?.notifyRoomDeleted(res.roomId, res.participantUserIds);
    return { success: true, deleted: true, roomId: res.roomId };
  }

  @UseGuards(JwtAuthGuard)
  @Patch('rooms/:id/settings')
  async updateRoomSettings(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body()
    body: {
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
    const room = await this.roomManager.updateRoomSettings(id, user.userId, body);
    return {
      success: true,
      roomId: room.roomId,
      name: room.name,
      maxPlayers: room.maxPlayers,
      language: room.language,
      difficulty: room.difficulty,
      wordCount: room.wordCount,
      trackTheme: room.trackTheme,
      isPrivate: room.isPrivate,
      passage: room.passage,
    };
  }
}
