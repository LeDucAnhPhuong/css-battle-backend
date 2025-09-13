import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Challenge, ChallengeDocument } from './schemas/challenge.schema';
import {
  CreateChallengeDto,
  UpdateChallengeDto,
  ChallengeResponseDto,
} from './dto';
import { ChallengeLevel } from './enums/challenge-level.enum';

@Injectable()
export class ChallengesService {
  constructor(
    @InjectModel(Challenge.name)
    private challengeModel: Model<ChallengeDocument>,
  ) {}

  async createChallenge(
    createChallengeDto: CreateChallengeDto,
    userId: string,
  ): Promise<ChallengeResponseDto> {
    const challenge = new this.challengeModel({
      ...createChallengeDto,
      createdBy: new Types.ObjectId(userId),
    });

    const savedChallenge = await challenge.save();
    return this.mapToResponseDto(savedChallenge);
  }

  async getAllChallenges(): Promise<ChallengeResponseDto[]> {
    const challenges = await this.challengeModel
      .find()
      .populate('createdBy', 'username')
      .sort({ createdAt: -1 });

    return challenges.map((challenge) => this.mapToResponseDto(challenge));
  }

  async getChallengesByLevel(): Promise<ChallengeResponseDto[]> {
    const challenges = await this.challengeModel
      .find()
      .populate('createdBy', 'username')
      .sort({ createdAt: -1 });

    return challenges.map((challenge) => this.mapToResponseDto(challenge));
  }
  async getChallengesRandomByLevel(
    usedChallengeIds: Set<string> = new Set<string>(),
  ): Promise<ChallengeResponseDto> {
    const challenges = await this.challengeModel
      .find({ _id: { $nin: Array.from(usedChallengeIds) } })
      .populate('createdBy', 'username')
      .sort({ createdAt: -1 });

    const randomIndex = Math.floor(Math.random() * challenges.length);

    const randomChallenge = challenges[randomIndex];
    return this.mapToResponseDto(randomChallenge);
  }

  async getChallengeById(id: string): Promise<ChallengeResponseDto> {
    const challenge = await this.challengeModel
      .findById(id)
      .populate('createdBy', 'username');

    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }

    return this.mapToResponseDto(challenge);
  }

  async updateChallenge(
    id: string,
    updateChallengeDto: UpdateChallengeDto,
    userId: string,
  ): Promise<ChallengeResponseDto> {
    const challenge = await this.challengeModel.findById(id);

    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }

    if (challenge.createdBy.toString() !== userId) {
      throw new ForbiddenException('Only challenge creator can update');
    }

    const updatedChallenge = await this.challengeModel
      .findByIdAndUpdate(id, updateChallengeDto, { new: true })
      .populate('createdBy', 'username');

    return this.mapToResponseDto(updatedChallenge);
  }

  async deleteChallenge(id: string, userId: string): Promise<void> {
    const challenge = await this.challengeModel.findById(id);

    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }

    if (challenge.createdBy.toString() !== userId) {
      throw new ForbiddenException('Only challenge creator can delete');
    }

    await this.challengeModel.findByIdAndDelete(id);
  }

  private mapToResponseDto(challenge: any): ChallengeResponseDto {
    return {
      _id: challenge?._id.toString(),
      image: challenge?.image,
      createdBy: challenge?.createdBy?.toString(),
      createdAt: challenge?.createdAt,
      updatedAt: challenge?.updatedAt,
    };
  }
}
