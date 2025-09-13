export class Event {
  id?: string;
  code: string;
  startTime: Date;
  endTime: Date;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;

  constructor(partial: Partial<Event>) {
    Object.assign(this, partial);
  }
}
