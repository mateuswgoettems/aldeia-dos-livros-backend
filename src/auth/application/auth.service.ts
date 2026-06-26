import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtPayload } from '../domain/auth-payload.interface';
import { AuthToken } from '../presentation/graphql/auth-token.type';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(email: string, password: string): Promise<AuthToken> {
    const { payload, passwordHash } = await this.resolveCredentials(email);

    const isValid = await bcrypt.compare(password, passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.generateTokens(payload);
  }

  async refreshToken(token: string): Promise<AuthToken> {
    try {
      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      const { sub, email, role, entityType } = payload;
      return this.generateTokens({ sub, email, role, entityType });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async validatePayload(payload: JwtPayload): Promise<JwtPayload | null> {
    if (payload.entityType === 'user') {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub, deletedAt: null },
      });
      return user ? payload : null;
    }

    const operator = await this.prisma.operator.findUnique({
      where: { id: payload.sub, deletedAt: null },
    });
    return operator ? payload : null;
  }

  private async resolveCredentials(
    email: string,
  ): Promise<{ payload: JwtPayload; passwordHash: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email, deletedAt: null },
    });

    if (user) {
      return {
        payload: {
          sub: user.id,
          email: user.email,
          role: user.role,
          entityType: 'user',
        },
        passwordHash: user.passwordHash,
      };
    }

    const operator = await this.prisma.operator.findUnique({
      where: { email, deletedAt: null },
    });

    if (operator) {
      return {
        payload: {
          sub: operator.id,
          email: operator.email,
          role: 'OPERATOR',
          entityType: 'operator',
        },
        passwordHash: operator.passwordHash,
      };
    }

    throw new UnauthorizedException('Invalid credentials');
  }

  private generateTokens(payload: JwtPayload): AuthToken {
    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.getOrThrow<string>('JWT_SECRET'),
      expiresIn: this.config.get<string>('JWT_EXPIRATION', '15m'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRATION', '7d'),
    });

    return {
      accessToken,
      refreshToken,
      entityType: payload.entityType,
      role: payload.role,
    };
  }
}
