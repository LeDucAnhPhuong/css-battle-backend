import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ChallengesService } from './challenges.service';
import {
  CreateChallengeDto,
  UpdateChallengeDto,
  ChallengeResponseDto,
} from './dto';
import { ChallengeLevel } from './enums/challenge-level.enum';
import { JwtAccessTokenGuard } from '../auth/guards/jwt-auth.guard';
import { Roles, RolesGuard, UserRole } from 'src/auth';
import {
  ApiBearerAuth,
  ApiBody,
  ApiTags,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';

@ApiTags('challenges')
@Controller('challenges')
@UseGuards(JwtAccessTokenGuard, RolesGuard)
@ApiBearerAuth()
export class ChallengesController {
  constructor(private readonly challengesService: ChallengesService) {}

  @Roles(UserRole.ADMIN)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBody({ type: CreateChallengeDto })
  @ApiResponse({ status: 201, description: 'Challenge created successfully' })
  async createChallenge(
    @Body() createChallengeDto: CreateChallengeDto,
    @Request() req,
  ): Promise<ChallengeResponseDto> {
    return this.challengesService.createChallenge(
      createChallengeDto,
      req.user.userId,
    );
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiQuery({ name: 'level', enum: ChallengeLevel, required: false })
  @ApiResponse({
    status: 200,
    description: 'Challenges retrieved successfully',
  })
  async getChallenges(): Promise<ChallengeResponseDto[]> {
    return this.challengesService.getAllChallenges();
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Challenge retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Challenge not found' })
  async getChallengeById(
    @Param('id') id: string,
  ): Promise<ChallengeResponseDto> {
    return this.challengesService.getChallengeById(id);
  }

  @Roles(UserRole.ADMIN)
  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: UpdateChallengeDto })
  @ApiResponse({ status: 200, description: 'Challenge updated successfully' })
  @ApiResponse({ status: 404, description: 'Challenge not found' })
  @ApiResponse({
    status: 403,
    description: 'Only challenge creator can update',
  })
  async updateChallenge(
    @Param('id') id: string,
    @Body() updateChallengeDto: UpdateChallengeDto,
    @Request() req,
  ): Promise<ChallengeResponseDto> {
    return this.challengesService.updateChallenge(
      id,
      updateChallengeDto,
      req.user.userId,
    );
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Challenge deleted successfully' })
  @ApiResponse({ status: 404, description: 'Challenge not found' })
  @ApiResponse({
    status: 403,
    description: 'Only challenge creator can delete',
  })
  async deleteChallenge(
    @Param('id') id: string,
    @Request() req,
  ): Promise<void> {
    return this.challengesService.deleteChallenge(id, req.user.userId);
  }
}
