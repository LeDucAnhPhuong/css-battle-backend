export enum MemberRole {
  HOST = 'host',
  GUEST = 'guest',
}

export class MemberEvent {
  id?: string;
  eventId: string;
  studentId: string;
  role: MemberRole;
  createdAt?: Date;
  updatedAt?: Date;

  constructor(partial: Partial<MemberEvent>) {
    Object.assign(this, partial);
  }
}
