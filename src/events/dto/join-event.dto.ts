import { IsString, Length } from 'class-validator';

export class JoinEventDto {
  @IsString()
  @Length(6, 6)
  code: string;
}
