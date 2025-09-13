import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { JwtAccessTokenGuard } from '../auth/guards/jwt-auth.guard';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { JoinEventDto } from './dto/join-event.dto';
import { Roles, RolesGuard, UserRole } from 'src/auth';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';

@ApiTags('events')
@Controller('events')
@UseGuards(JwtAccessTokenGuard, RolesGuard)
@ApiBearerAuth()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Roles(UserRole.ADMIN)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBody({ type: CreateEventDto })
  async createEvent(@Body() createEventDto: CreateEventDto, @Request() req) {
    return this.eventsService.createEvent(createEventDto, req.user.studentId);
  }

  @Post('join')
  @HttpCode(HttpStatus.OK)
  async joinEvent(@Body() joinEventDto: JoinEventDto, @Request() req) {
    return this.eventsService.joinEvent(joinEventDto, req.user.studentId);
  }

  @Roles(UserRole.ADMIN)
  @Get('result')
  async getAllBattleResults() {
    return await this.eventsService.getAllBattleResults();
  }

  @Get(':id/members')
  async getEventMembers(@Param('id') id: string) {
    return this.eventsService.getEventMembers(id);
  }

  @Patch(':id/toggle-status')
  async toggleEventStatus(@Param('id') id: string, @Request() req) {
    return this.eventsService.toggleEventStatus(id, req.user.studentId);
  }
}
