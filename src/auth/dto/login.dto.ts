import { IsString, IsNotEmpty, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'Student ID in format: 2 letters + 6 digits',
    example: 'de180914',
    pattern: '^[a-zA-Z]{2}\\d{6}$',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-Z]{2}\d{6}$/, {
    message:
      'Student ID must be in format: 2 letters + 6 digits (e.g., de180914)',
  })
  studentId: string;

  @ApiProperty({
    description: 'User password',
    example: 'mypassword123',
  })
  @IsString()
  @IsNotEmpty()
  password: string;
}
