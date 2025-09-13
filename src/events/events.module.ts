import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { Event, EventSchema } from './schemas/event.schema';
import { MemberEvent, MemberEventSchema } from './schemas/member-event.schema';
import { JwtModule } from '@nestjs/jwt';
import { JwtAccessTokenStrategy } from 'src/auth';
import { Battle } from './entities/battle.entity';
import { BattleSchema } from './schemas/battle.schema';
import { EventGateway } from './events.gateway';
import { UserModule } from 'src/user/user.module';
import {
  BattleRecord,
  BattleRecordSchema,
} from './schemas/battle-record.schema';
import { ChallengesModule } from 'src/challenges/challenges.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Event.name, schema: EventSchema },
      { name: MemberEvent.name, schema: MemberEventSchema },
      { name: Battle.name, schema: BattleSchema },
      { name: BattleRecord.name, schema: BattleRecordSchema },
    ]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-secret-key',
      signOptions: { expiresIn: '24h' },
    }),
    UserModule,
    ChallengesModule,
  ],
  controllers: [EventsController],
  providers: [EventsService, JwtAccessTokenStrategy, EventGateway],
  exports: [EventsService, EventGateway],
})
export class EventsModule {}
