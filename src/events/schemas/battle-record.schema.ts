import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BattleRecordDocument = BattleRecord & Document;

@Schema({ timestamps: true })
export class BattleRecord {
  @Prop({ required: true })
  eventId: string;

  @Prop({ required: true })
  eventCode: string;

  @Prop({ required: true, default: 0 })
  stage: number;
}

export const BattleRecordSchema = SchemaFactory.createForClass(BattleRecord);
