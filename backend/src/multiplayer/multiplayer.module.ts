import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MultiplayerGateway } from './multiplayer.gateway';
import { MultiplayerController } from './multiplayer.controller';
import { RoomManager } from './room.manager';
import { AuthModule } from '../auth/auth.module';
import { TypingModule } from '../typing/typing.module';
import { RacingModule } from '../racing/racing.module';
import { UsersModule } from '../users/users.module';
import {
  ContestRoom,
  ContestRoomSchema,
  RoomCreationRecord,
  RoomCreationRecordSchema,
} from './schemas/contest-room.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ContestRoom.name, schema: ContestRoomSchema },
      { name: RoomCreationRecord.name, schema: RoomCreationRecordSchema },
    ]),
    AuthModule,
    TypingModule,
    RacingModule,
    UsersModule,
  ],
  controllers: [MultiplayerController],
  providers: [MultiplayerGateway, RoomManager],
  exports: [RoomManager],
})
export class MultiplayerModule {}
