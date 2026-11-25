import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../application/auth.service';
import { JwtPayload, SignedJwtPayload } from '../domain/auth-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly authService: AuthService,
  ) {
    const secret = config.getOrThrow<string>('JWT_SECRET');
    if (secret === config.getOrThrow<string>('JWT_REFRESH_SECRET')) {
      throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be different');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: SignedJwtPayload): Promise<JwtPayload> {
    if (payload.typ !== 'access') {
      throw new UnauthorizedException();
    }
    const user = await this.authService.validatePayload(payload);
    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  }
}
