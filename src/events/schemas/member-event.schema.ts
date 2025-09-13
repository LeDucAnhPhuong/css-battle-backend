import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type MemberEventDocument = MemberEvent & Document;

export enum MemberRole {
  HOST = 'host',
  GUEST = 'guest',
}

@Schema({ timestamps: true })
export class MemberEvent {
  @Prop({ type: Types.ObjectId, ref: 'Event', required: true })
  eventId: Types.ObjectId;
  @Prop({ type: String, required: true })
  eventCode: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  studentId: Types.ObjectId;

  @Prop({ enum: MemberRole, required: true })
  role: MemberRole;
}

export const MemberEventSchema = SchemaFactory.createForClass(MemberEvent);

MemberEventSchema.index({ eventId: 1, studentId: 1 }, { unique: true });
