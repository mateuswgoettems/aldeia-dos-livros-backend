import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { verify, hash, hashSync } from '@node-rs/bcrypt';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/cache/redis.service';
import { UserService } from '../../user/application/user.service';
import { JwtPayload } from '../domain/auth-payload.interface';
import { AuthToken } from '../presentation/graphql/auth-token.type';
import { ChangePasswordInput } from '../presentation/graphql/change-password.input';
import { SignUpInput } from '../presentation/graphql/sign-up.input';

/**
 * Self-signup accounts get a system-assigned matrícula. Base36 timestamp
 * keeps it unique in practice and within the VarChar(10) column; the caller
 * retries once with a fresh value on the (unlikely) collision.
 */
function generateMatricula(): string {
  return `A${Date.now().toString(36).toUpperCase()}`;
}

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_ATTEMPT_WINDOW_SECONDS = 15 * 60;

/**
 * Checked when the email matches no account, so a miss costs the same bcrypt
 * work as a wrong password and response time does not reveal which emails
 * are registered. Same cost factor as the stored hashes.
 */
const UNKNOWN_ACCOUNT_HASH = hashSync(randomUUID(), 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly userService: UserService,
  ) {}

  async signUp(input: SignUpInput): Promise<AuthToken> {
    const attempt = () =>
      this.userService.create({ ...input, matricula: generateMatricula() });

    let user: Awaited<ReturnType<typeof attempt>>;
    try {
      user = await attempt();
    } catch (err) {
      const isUniqueCollision =
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002';
      if (!isUniqueCollision) throw err;
      user = await attempt();
    }

    return this.generateTokens({
      sub: user.id,
      email: user.email,
      role: user.role,
      entityType: 'user',
      mustChangePassword: false,
    });
  }

  async login(email: string, password: string): Promise<AuthToken> {
    // Unknown emails are counted too, so the lockout itself does not reveal
    // which accounts exist.
    const attemptsKey = `auth:login-attempts:${email.toLowerCase()}`;
    const attempts = await this.countLoginAttempt(attemptsKey);
    if (attempts > MAX_LOGIN_ATTEMPTS) {
      throw new HttpException(
        HttpException.createBody(
          'Too many login attempts. Try again later.',
          'Too Many Requests',
          HttpStatus.TOO_MANY_REQUESTS,
        ),
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const credentials = await this.resolveCredentials(email);
    const isValid = await verify(
      password,
      credentials?.passwordHash ?? UNKNOWN_ACCOUNT_HASH,
    );
    if (!credentials || !isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.redis.del(attemptsKey);
    return this.generateTokens(credentials.payload);
  }

  async refreshToken(token: string): Promise<AuthToken> {
    try {
      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      const { sub, email, role, entityType, mustChangePassword } = payload;
      return this.generateTokens({
        sub,
        email,
        role,
        entityType,
        mustChangePassword,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async changePassword(
    userId: number,
    entityType: string,
    input: ChangePasswordInput,
  ): Promise<AuthToken> {
    const { currentPassword, newPassword } = input;

    let storedHash: string;
    let payload: JwtPayload;

    if (entityType === 'user') {
      const user = await this.prisma.user.findUnique({
        where: { id: userId, deletedAt: null },
      });
      if (!user) throw new UnauthorizedException('Invalid current password');
      storedHash = user.passwordHash;
      payload = {
        sub: user.id,
        email: user.email,
        role: user.role,
        entityType: 'user',
        mustChangePassword: false,
      };
    } else {
      const operator = await this.prisma.operator.findUnique({
        where: { id: userId, deletedAt: null },
      });
      if (!operator)
        throw new UnauthorizedException('Invalid current password');
      storedHash = operator.passwordHash;
      payload = {
        sub: operator.id,
        email: operator.email,
        role: 'OPERATOR',
        entityType: 'operator',
      };
    }

    const isValid = await verify(currentPassword, storedHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid current password');
    }

    const passwordHash = await hash(newPassword, 10);
    const salt = passwordHash.substring(0, 29);

    if (entityType === 'user') {
      await this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash, salt, mustChangePassword: false },
      });
    } else {
      await this.prisma.operator.update({
        where: { id: userId },
        data: { passwordHash, salt },
      });
    }

    // Fresh tokens so the cleared mustChangePassword claim takes effect
    // immediately instead of surviving until the old token expires.
    return this.generateTokens(payload);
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

  /**
   * Returns how many attempts this key has made in the current window,
   * including this one. SET NX EX and INCR run in one MULTI, so the window
   * starts at the first attempt and the counter can never be left without a
   * TTL (which would lock the email out for good).
   */
  private async countLoginAttempt(key: string): Promise<number> {
    const results = await this.redis
      .multi()
      .set(key, 0, 'EX', LOGIN_ATTEMPT_WINDOW_SECONDS, 'NX')
      .incr(key)
      .exec();
    const [error, attempts] = results?.[1] ?? [];
    if (error) throw error;
    if (typeof attempts !== 'number') {
      throw new Error('Login attempt counter returned no count');
    }
    return attempts;
  }

  private async resolveCredentials(
    email: string,
  ): Promise<{ payload: JwtPayload; passwordHash: string } | null> {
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
          mustChangePassword: user.mustChangePassword,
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

    return null;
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
      mustChangePassword: payload.mustChangePassword ?? false,
    };
  }
}
