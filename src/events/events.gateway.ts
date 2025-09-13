import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Battle } from './entities/battle.entity';
import { Model } from 'mongoose';
import { BattleDocument } from './schemas/battle.schema';
import { MemberEvent, MemberRole } from './schemas/member-event.schema';
import { EventsService } from './events.service';
import { ChallengesService } from 'src/challenges/challenges.service';
import { ChallengeLevel } from 'src/challenges/enums/challenge-level.enum';
import { ChallengeResponseDto } from 'src/challenges/dto';

// app.gateway.ts
@WebSocketGateway({
  namespace: `/ws/event`,
  cors: { origin: '*' },
})
export class EventGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() io: Server;

  private roundTimers = new Map<string, NodeJS.Timeout>();
  private startTimeouts = new Map<string, NodeJS.Timeout>();
  private usedChallenges = new Map<string, Set<string>>();
  private stageChallenges = new Map<
    string,
    Map<string, ChallengeResponseDto>
  >();

  private setRoundInterval(eventId: string, fn: () => void) {
    this.clearRoundInterval(eventId);
    const t = setInterval(fn, 300000);
    this.roundTimers.set(eventId, t);
  }
  private clearRoundInterval(eventId: string) {
    const t = this.roundTimers.get(eventId);
    if (t) clearInterval(t);
    this.roundTimers.delete(eventId);
  }

  constructor(
    @InjectModel(Battle.name)
    private BattleActionModel: Model<BattleDocument>,
    @InjectModel(MemberEvent.name)
    private memberEventModel: Model<MemberEvent>,
    private readonly jwtService: JwtService,
    private readonly eventsService: EventsService,
    private readonly ChallengesService: ChallengesService,
  ) {}

  async handleConnection(client: Socket) {
    // Xác thực token handshake
    const token = client.handshake.auth?.token as string;

    try {
      const payload = this.jwtService.verify(token);

      const member = await this.memberEventModel
        .findById(payload.memberId)
        .exec();
      console.log('member', member);
      if (!member) throw new Error('Invalid member');

      client.data = {
        studentId: member.studentId.toString(),
        eventId: member.eventId.toString(),
        eventCode: member.eventCode,
        role: member.role,
        hp: member.role === MemberRole.HOST ? 10000 : 10,
        point: 0,
      };
      await this.onJoin(client);
    } catch (error) {
      console.log('error connect', error);
      client.disconnect(true);
      return;
    }
  }

  async handleDisconnect(client: Socket) {
    try {
      const { eventId, studentId } = client.data || {};
      if (!eventId) return;

      // 1) Cập nhật trạng thái battle của user vừa rời
      if (studentId) {
        await this.BattleActionModel.updateOne(
          { eventId, studentId },
          { $set: { hp: 0, isLeave: false } },
        );
      }

      // 2) Kiểm tra còn ai trong room không (KHÔNG đụng adapter.rooms)
      const roomName = this.eventRoom(eventId);

      // Cách A: nhanh, trả về Set<socketId>
      const socketIds = await this.io.in(roomName).allSockets();

      // (tuỳ chọn) nếu cần biết ai còn sống để pause/emit gì đó,
      // bạn có thể lấy chi tiết sockets:
      // const sockets = await this.io.in(roomName).fetchSockets();

      if (socketIds.size === 0) {
        // Không còn ai trong phòng -> dọn dẹp timer/interval
        this.clearRoundInterval(eventId);

        const t = this.startTimeouts.get(eventId);
        if (t) clearTimeout(t);
        this.startTimeouts.delete(eventId);

        // (tuỳ chọn) emit/log nếu cần
        // this.logger.log(`Room ${roomName} empty. Cleaned timers.`);
      }

      // (tuỳ chọn) nếu host rời phòng thì auto-pause:
      // if (client.data?.role === 'host') {
      //   this.io.to(roomName).emit('battle:paused', { reason: 'host-left' });
      // }
    } catch (err) {
      // Đừng để lỗi trong disconnect làm sập tiến trình
      // Ghi log rồi nuốt lỗi
      console.error?.('handleDisconnect error', err);
    }
  }

  // Cho phép join room rõ ràng (tách khỏi connection để kiểm soát)
  async onJoin(@ConnectedSocket() client: Socket) {
    const { eventId, role, eventCode, studentId } = client.data;

    await client.join(this.eventRoom(eventId));

    if (role !== MemberRole.HOST) {
      const existing = await this.BattleActionModel.findOne({
        eventId,
        studentId,
      });

      if (!existing) {
        await this.BattleActionModel.create({
          eventId,
          eventCode,
          studentId,
          point: 0,
          time: new Date(),
          hp: 10,
          stage: 0,
          isLive: true,
          isLeave: true,
        });
      } else if (!existing.isLeave) {
        await this.BattleActionModel.findByIdAndUpdate(existing._id, {
          eventId,
          eventCode,
          studentId,
          point: 0,
          time: new Date(),
          hp: 10,
          stage: 0,
          isLive: true,
          isLeave: true,
        });
      }
    }

    const existUserInBattle: Battle[] | null =
      await this.BattleActionModel.find({
        eventId,
        isLeave: true,
      });

    if (role !== MemberRole.HOST) {
      client.to(this.eventRoom(eventId)).emit('system', {
        studentId: client.data.studentId,
        msg: 'user-joined',
      });
    }
    client.emit('system', {
      msg: 'async-user-joined',
      studentId: client.data.studentId,
      isFirst: !existUserInBattle,
      currentPlayers: existUserInBattle?.map((b) => b.studentId) || [],
    });
    return { ok: true };
  }

  // Chat
  @SubscribeMessage('chat:send')
  onChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { eventCode: string; msg: string },
  ) {
    const { studentId, eventId, eventCode } = client.data;

    this.io.to(this.eventRoom(eventId)).emit('chat:new', {
      eventCode,
      studentId,
      msg: data.msg,
      createdAt: new Date(),
    });

    return { ok: true };
  }

  // Battle action
  @SubscribeMessage('battle:action')
  async startBattle(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { eventId: string; point: string; time?: string },
  ) {
    const { eventCode, eventId, role, studentId } = client.data;

    if (role !== MemberRole.HOST) {
      return { ok: false, error: 'chỉ có host mới bắt đầu battle' };
    }

    await this.eventsService.createBattleRecord(eventId, eventCode);
    await this.handleSendBattleUpdate(eventId);

    const startTimeout = setTimeout(() => {
      this.io.to(this.eventRoom(eventId)).emit('battle:submit');

      setTimeout(() => {
        this.onBattleEndStage(client);
      }, 1000);
    }, 300000);

    this.startTimeouts.set(eventId, startTimeout);

    return { ok: true };
  }

  handleSendBattleUpdate = async (eventId: string) => {
    const challenge = await this.ChallengesService.getChallengesRandomByLevel(
      this.usedChallenges.get(eventId) ?? new Set<string>(),
    );

    if (challenge) {
      if (!this.usedChallenges.has(eventId)) {
        this.usedChallenges.set(eventId, new Set<string>());
      }
      this.usedChallenges.get(eventId)?.add(challenge._id);

      this.io.to(this.eventRoom(eventId)).emit('battle:create', {
        challenge,
      });
    }
  };

  // Emit sau commit cho "lobby" (danh sách event mới tạo)
  emitToLobby(event: string, data: any) {
    this.io.to('lobby').emit(event, data);
  }

  // Client có thể join lobby để thấy event mới
  @SubscribeMessage('battle:update')
  async onBattleUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    const { studentId, eventId, eventCode } = client.data;

    const battle = await this.eventsService.getBattleRecordByEventId(eventId);

    const myBattle = await this.BattleActionModel.findOne({
      eventId,
      eventCode,
      studentId,
    });

    await this.BattleActionModel.findByIdAndUpdate(myBattle?.id, {
      point: data.point,
      time: new Date(),
    });

    // Emit to all admin connections globally for admin results page
    this.io.emit('battle:result', {
      studentId,
      eventCode,
      point: data.point,
      time: new Date(),
    });

    // Emit personal result to the player
    client.emit('battle:my-result', {
      point: data.point,
      time: new Date(),
    });
  }

  @SubscribeMessage('battle:end_stage')
  async onBattleEndStage(@ConnectedSocket() client: Socket) {
    const { eventId, role }: { eventId: string; role: MemberRole } =
      client.data;

    if (role !== MemberRole.HOST) {
      return { ok: false, error: 'chỉ có host mới kết thúc stage' };
    }

    const battleRecord =
      await this.eventsService.getBattleRecordByEventId(eventId);
    if (!battleRecord) return;
    const battles = await this.BattleActionModel.find({
      eventId,
      stage: battleRecord?.stage,
    });

    battles?.sort((a, b) => {
      return b.point - a.point;
    });

    await this.handleSendBattleUpdate(eventId);
    return { ok: true };
  }

  private eventRoom(eventId: string) {
    return `event:${eventId}`;
  }
}
