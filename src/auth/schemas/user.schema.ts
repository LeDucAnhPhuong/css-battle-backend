import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

export enum UserRole {
  ADMIN = 'admin',
  STUDENT = 'student',
}

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true })
  studentId: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true, default: 'default123' })
  password: string;

  @Prop({
    default:
      'https://cdn.tuoitre.vn/471584752817336320/2024/7/23/capybara-fpt-poly-2-17217525381221125011346.jpg',
  })
  avatar: string;

  @Prop({ enum: UserRole, default: UserRole.STUDENT })
  role: UserRole;
}

export const UserSchema = SchemaFactory.createForClass(User);
