export class BattleRecord {
  eventCode: string;
  stage: number;
  eventId: string;
  constructor(partial: Partial<BattleRecord>) {
    Object.assign(this, partial);
  }
}
