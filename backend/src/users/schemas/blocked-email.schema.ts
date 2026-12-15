import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type BlockedEmailDocument = BlockedEmail & Document;

@Schema({ timestamps: true })
export class BlockedEmail {
  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  email: string;

  @Prop({ default: 'Blocked by platform administrator' })
  reason: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null })
  blockedByAdminId: MongooseSchema.Types.ObjectId | null;

  @Prop({ default: 'ADMIN' })
  blockedByUsername: string;
}

export const BlockedEmailSchema = SchemaFactory.createForClass(BlockedEmail);
