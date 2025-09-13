import { ApiProperty } from '@nestjs/swagger';
import { ChallengeLevel } from '../enums/challenge-level.enum';

export class ChallengeResponseDto {
  @ApiProperty({
    example: '507f1f77bcf86cd799439011',
    description: 'Challenge ID',
  })
  _id: string;

  @ApiProperty({
    example: 'https://example.com/challenge-image.png',
    description: 'URL of the challenge image',
  })
  image: string;

  @ApiProperty({
    example: '507f1f77bcf86cd799439012',
    description: 'ID of the user who created the challenge',
  })
  createdBy: string;

  @ApiProperty({
    example: '2023-12-01T10:00:00Z',
    description: 'Challenge creation timestamp',
  })
  createdAt: Date;

  @ApiProperty({
    example: '2023-12-01T10:00:00Z',
    description: 'Challenge last update timestamp',
  })
  updatedAt: Date;
}
