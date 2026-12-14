import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ContestRoomDocument = ContestRoom & Document;
export type RoomCreationRecordDocument = RoomCreationRecord & Document;

@Schema({ timestamps: true })
export class ContestRoom {
  @Prop({ required: true, unique: true, uppercase: true, trim: true, index: true })
  roomId: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, index: true })
  creatorUserId: string;

  @Prop({ required: true })
  hostUserId: string;

  @Prop({ default: false })
  isPrivate: boolean;

  @Prop({ default: 3 })
  minPlayers: number;

  @Prop({ default: 7 })
  maxPlayers: number;

  @Prop({ default: 'EN' })
  language: string;

  @Prop({ default: 'MEDIUM' })
  difficulty: string;

  @Prop({ default: 50 })
  wordCount: number;

  @Prop({ default: 'mountain_peak' })
  trackTheme: string;

  @Prop({ default: 'WAITING', index: true })
  state: string;

  @Prop({ type: Object, required: true })
  passage: {
    id: string;
    title: string;
    content: string;
    wordCount: number;
    charCount: number;
  };

  @Prop({ type: [String], default: [], index: true })
  participantIds: string[];

  @Prop({ type: [Object], default: [] })
  participantsSnapshot: Array<any>;

  @Prop({ required: true })
  expiresAt: Date;
}

export const ContestRoomSchema = SchemaFactory.createForClass(ContestRoom);
ContestRoomSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
ContestRoomSchema.index({ creatorUserId: 1, createdAt: -1 });

@Schema({ timestamps: true })
export class RoomCreationRecord {
  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true })
  roomId: string;

  @Prop({ default: () => new Date() })
  createdAt: Date;
}

export const RoomCreationRecordSchema = SchemaFactory.createForClass(RoomCreationRecord);
// Auto-expire records after 15 hours (54,000 seconds) matching rolling creation limit window
RoomCreationRecordSchema.index({ createdAt: 1 }, { expireAfterSeconds: 54000 });
RoomCreationRecordSchema.index({ userId: 1, createdAt: 1 });
