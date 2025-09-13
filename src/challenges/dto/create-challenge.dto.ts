import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsArray, IsOptional } from 'class-validator';
import { ChallengeLevel } from '../enums/challenge-level.enum';

export class CreateChallengeDto {
  @ApiProperty({
    example: 'https://example.com/challenge-image.png',
    description: 'URL of the challenge image',
  })
  @IsString()
  image: string;

  @ApiProperty({
    example: ['#ff5733', '#33c4ff', '#75ff33'],
    description:
      'Array of hex color codes for materials needed in the challenge',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  materials?: string[];
}
