import { IsString, IsNotEmpty, Matches, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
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
    description: 'Full name of the user',
    example: 'Nguyen Van A',
    minLength: 2,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2, { message: 'Name must be at least 2 characters long' })
  name: string;
}
