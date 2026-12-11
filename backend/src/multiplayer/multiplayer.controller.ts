import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { RoomManager } from './room.manager';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('multiplayer')
export class MultiplayerController {
  constructor(private readonly roomManager: RoomManager) {}

  @Get('rooms')
  getPublicRooms() {
    return this.roomManager.getPublicRooms();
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

  @Get('rooms/:id')
  async getRoom(@Param('id') id: string) {
    const code = this.roomManager.normalizeRoomCode(id);
    const room = (await this.roomManager.getRoomOrHydrate(code)) || this.roomManager.getRoom(id);
    if (!room) return null;
    return {
      roomId: room.roomId,
      name: room.name,
      hostUserId: room.hostUserId,
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      isPrivate: room.isPrivate,
      language: room.language || 'EN',
      difficulty: room.difficulty || 'MEDIUM',
      wordCount: room.wordCount || room.passage?.wordCount || 50,
      trackTheme: room.trackTheme || 'neon_city',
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

  @Get('rooms/:id/results')
  getRoomResults(@Param('id') id: string) {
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
    return {
      success: true,
      roomId: room.roomId,
      name: room.name,
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      language: room.language,
      difficulty: room.difficulty,
      wordCount: room.wordCount,
      trackTheme: room.trackTheme,
      state: room.state,
    };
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
