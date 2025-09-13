import { ChallengeLevel } from '../enums/challenge-level.enum';

export class Challenge {
  id?: string;
  image: string;
  materials: string[];
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;

  constructor(partial: Partial<Challenge>) {
    Object.assign(this, partial);
  }
}
