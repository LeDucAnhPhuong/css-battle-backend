import {
  Injectable,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Event, EventDocument } from './schemas/event.schema';
import { MemberEvent, MemberRole } from './schemas/member-event.schema';
import { CreateEventDto } from './dto/create-event.dto';
import { JoinEventDto } from './dto/join-event.dto';
import { JwtService } from '@nestjs/jwt';
import { BattleRecord } from './schemas/battle-record.schema';
import { Battle } from './entities/battle.entity';
import { Event as EventEntity } from './entities/event.entity';

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(Event.name) private eventModel: Model<EventDocument>,
    @InjectModel(MemberEvent.name)
    private memberEventModel: Model<MemberEvent>,
    @InjectModel(BattleRecord.name)
    private battleRecordModel: Model<BattleRecord>,
    @InjectModel(Battle.name)
    private battleModel: Model<Battle>,
    private jwtService: JwtService,
  ) {}

  async createEvent(
    createEventDto: CreateEventDto,
    studentId: string,
  ): Promise<{ event: EventDocument; wsToken: string }> {
    const code = await this.generateUniqueCode();

    const event = new this.eventModel({
      ...createEventDto,
      code,
      startTime: new Date(createEventDto.startTime),
      endTime: new Date(createEventDto.endTime),
    });

    const savedEvent = await event.save();

    const hostEvent = await this.memberEventModel.create({
      eventId: savedEvent._id,
      eventCode: code,
      studentId,
      role: MemberRole.HOST,
    });

    const wsToken = this.jwtService.sign({
      studentId,
      memberId: hostEvent._id,
    });

    return { event: savedEvent, wsToken };
  }

  async joinEvent(
    joinEventDto: JoinEventDto,
    studentId: string,
  ): Promise<{ memberEvent: MemberEvent; wsToken: string }> {
    const event = await this.eventModel.findOne({
      code: joinEventDto.code,
      isActive: true,
    });

    if (!event) {
      throw new BadRequestException('Event not found or inactive');
    }

    const now = new Date();
    if (now < event.startTime || now > event.endTime) {
      throw new BadRequestException('Event is not currently active');
    }

    const existingMember = await this.memberEventModel.findOne({
      eventCode: joinEventDto.code,
      studentId,
    });

    if (existingMember) {
      const wsToken = this.jwtService.sign({
        studentId,
        memberId: existingMember._id,
      });

      return { memberEvent: existingMember, wsToken };
    }

    const memberEvent = await this.memberEventModel.create({
      eventCode: event.code,
      eventId: event._id,
      studentId,
      role: MemberRole.GUEST,
    });

    const wsToken = this.jwtService.sign({
      studentId,
      memberId: memberEvent._id,
    });

    return { memberEvent, wsToken };
  }

  async getAllBattleResults(): Promise<Battle[]> {
    const battle = await this.battleModel
      .find()
      .populate('studentId')
      .populate('eventId');

    return battle;
  }

  async decreaseHpForLosers(eventId: string, stage: number) {
    const decHP = this.fibonacci(stage);

    // 1) Lấy danh sách bài nộp theo stage, sort giảm dần điểm
    const actions = await this.battleModel
      .find({
        eventId: new Types.ObjectId(eventId),
        stage,
      })
      .sort({ point: -1, time: 1 }) // top trước, tie-break theo time
      .select('studentId');

    // 2) Từ hạng 5 trở đi (index 4)
    const loserStudentIds = actions.slice(4).map((a) => a.studentId);

    if (loserStudentIds.length === 0) {
      return { updated: 0 };
    }

    // 3) Trừ máu trước
    await this.memberEventModel.updateMany(
      {
        eventId: new Types.ObjectId(eventId),
        studentId: { $in: loserStudentIds.map((id) => id) },
      },
      { $inc: { hp: -decHP } },
    );

    // 4) Check lại những ai HP <= 0 → set isLive:false
    const losers = await this.battleModel.find({
      eventId: new Types.ObjectId(eventId),
      studentId: { $in: loserStudentIds.map((id) => id) },
    });

    const deadStudentIds = losers
      .filter((l) => (l?.hp ?? 0) <= 0)
      .map((l) => l.studentId);

    if (deadStudentIds.length > 0) {
      await this.memberEventModel.updateMany(
        {
          eventId: new Types.ObjectId(eventId),
          studentId: {
            $in: deadStudentIds.map((id) => id),
          },
        },
        { $set: { isLive: false } },
      );
    }

    return { updated: loserStudentIds, dead: deadStudentIds };
  }

  private fibonacci(n: number): number {
    if (n <= 0) return 1;
    if (n === 1) return 1;
    let a = 1,
      b = 1,
      temp;
    for (let i = 2; i <= n; i++) {
      temp = a + b;
      a = b;
      b = temp;
    }
    return b;
  }

  async getEventMembers(eventId: string): Promise<MemberEvent[]> {
    return this.memberEventModel
      .find({ eventId: new Types.ObjectId(eventId) })
      .populate('studentId');
  }

  async toggleEventStatus(eventId: string, studentId: string): Promise<Event> {
    const event = await this.eventModel.findById(eventId);

    if (!event) {
      throw new BadRequestException('Event not found');
    }

    event.isActive = !event.isActive;
    return event.save();
  }

  public async createBattleRecord(eventId: string, eventCode: string) {
    return await this.battleRecordModel.create({
      eventId: new Types.ObjectId(eventId),
      eventCode,
      stage: 0,
    });
  }
  public async updateBattleRecord(id: string): Promise<BattleRecord | null> {
    const record = await this.battleRecordModel.findById(id);

    if (!record) throw new BadRequestException('Record not found');

    return await this.battleRecordModel.findByIdAndUpdate(
      id,
      { stage: record.stage + 1 },
      { new: true },
    );
  }
  public async getBattleRecordByEventId(
    eventId: string,
  ): Promise<BattleRecord | null> {
    const record = await this.battleRecordModel.findOne({ eventId });

    if (!record) throw new BadRequestException('Record not found');

    return record;
  }

  private async generateUniqueCode(): Promise<string | null> {
    let code: string;
    let isUnique = false;

    while (!isUnique) {
      code = Math.floor(100000 + Math.random() * 900000).toString();

      const existingEvent = await this.checkExistEvent(code);

      if (!existingEvent) {
        isUnique = true;
        return code;
      }
    }
    return null;
  }

  private async checkExistEvent(code: string): Promise<boolean> {
    const event = await this.eventModel.findOne({ code, isActive: true });

    if (!event) return false;

    if (event?.startTime > new Date() || event?.endTime < new Date()) {
      return false;
    }
    return true;
  }
}
