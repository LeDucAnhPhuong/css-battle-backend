export class Battle {
  id?: string;
  eventId: string;
  eventCode: string;
  studentId: string;
  point: number;
  stage: number;
  hp: number;
  isLive: boolean;
  isLeave: boolean;
  time: Date;
  createdAt?: Date;
  updatedAt?: Date;
  constructor(partial: Partial<Battle>) {
    Object.assign(this, partial);
  }
}
