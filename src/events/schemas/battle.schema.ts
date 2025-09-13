import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BattleDocument = Battle & Document;

@Schema({ timestamps: true })
export class Battle {
  @Prop({ required: true })
  eventId: string;

  @Prop({ required: true })
  eventCode: string;

  @Prop({ required: true })
  studentId: string;

  @Prop({ required: true })
  point: number;

  @Prop({ required: true })
  time: Date;

  @Prop({ required: true, default: true })
  isLeave: boolean;
}

export const BattleSchema = SchemaFactory.createForClass(Battle);
BattleSchema.index({ eventId: 1, studentId: 1 }, { unique: true });
