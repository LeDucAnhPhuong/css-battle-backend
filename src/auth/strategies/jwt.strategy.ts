import { UserService } from './../../user/user.service';
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UnauthorizedException } from '@nestjs/common';

interface TokenPayload {
  studentId: string;
}

@Injectable()
export class JwtAccessTokenStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private UserService: UserService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'your-secret-key',
    });
  }

  async validate(payload: TokenPayload) {
    const { studentId } = payload;

    const citizen = await this.UserService.findByStudentId(studentId);
    if (!citizen) {
      throw new UnauthorizedException(
        'Quyền truy cập bị từ chối: Không tìm thấy công dân.',
      );
    }

    return payload;
  }
}
