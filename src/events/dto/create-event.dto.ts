import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsBoolean } from 'class-validator';

export class CreateEventDto {
  @ApiProperty({
    example: new Date().toISOString(),
  })
  @IsDateString()
  startTime: string;

  @ApiProperty({
    example: new Date().toISOString(),
  })
  @IsDateString()
  endTime: string;
}
