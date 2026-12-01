import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { verify, hash, hashSync } from '@node-rs/bcrypt';
import { Operator, Prisma, User } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/cache/redis.service';
import { UserService } from '../../user/application/user.service';
import {
  AccountClaims,
  EntityType,
  JwtPayload,
  SignedJwtPayload,
} from '../domain/auth-payload.interface';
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

const DEFAULT_REFRESH_EXPIRATION = '7d';
const EXPIRATION_UNIT_SECONDS: Record<string, number> = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86400,
};

/**
 * Reads the same `<number><unit>` strings jsonwebtoken takes (and bare
 * seconds), so a revoked session can be held exactly as long as the refresh
 * token that could otherwise revive it.
 */
function toSeconds(expiration: string): number {
  const match = /^(\d+)([smhd])?$/.exec(expiration.trim());
  if (!match) return toSeconds(DEFAULT_REFRESH_EXPIRATION);
  const [, amount, unit] = match;
  return Number(amount) * (unit ? EXPIRATION_UNIT_SECONDS[unit] : 1);
}

const revokedSessionKey = (sid: string) => `auth:revoked-session:${sid}`;
const usedRefreshKey = (jti: string) => `auth:used-refresh:${jti}`;

/** The token claims always mirror the account row, never the previous token. */
function toUserClaims(user: User): AccountClaims {
  return {
    sub: user.id,
    email: user.email,
    role: user.role,
    entityType: 'user',
    mustChangePassword: user.mustChangePassword,
    tokenVersion: user.tokenVersion,
  };
}

function toOperatorClaims(operator: Operator): AccountClaims {
  return {
    sub: operator.id,
    email: operator.email,
    role: 'OPERATOR',
    entityType: 'operator',
    mustChangePassword: false,
    tokenVersion: operator.tokenVersion,
  };
}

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
        err.code === 'P2002' &&
        [err.meta?.target].flat().join(',').includes('matricula');
      if (!isUniqueCollision) throw err;
      user = await attempt();
    }

    return this.generateTokens(toUserClaims(user));
  }

  async login(
    email: string,
    password: string,
    clientIp: string | null,
  ): Promise<AuthToken> {
    // Only failures count, per email+IP, so a stranger guessing an email
    // cannot lock the owner out from another address. Unknown emails are
    // counted too, so the lockout does not reveal which accounts exist. With
    // no IP the bucket is per email: never unlimited.
    const attemptsKey = `auth:login-attempts:${email.toLowerCase()}:${clientIp ?? 'unattributed'}`;
    const failures = Number((await this.redis.get(attemptsKey)) ?? 0);
    if (failures >= MAX_LOGIN_ATTEMPTS) {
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
      await this.recordFailedLogin(attemptsKey);
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.redis.del(attemptsKey);
    return this.generateTokens(credentials.claims);
  }

  /**
   * Revokes this session alone — the account's other devices carry their own
   * session id and stay signed in. The entry only has to outlive the refresh
   * token that could otherwise revive the session.
   */
  async logout(session: JwtPayload): Promise<boolean> {
    await this.redis.set(
      revokedSessionKey(session.sid),
      '1',
      'EX',
      this.refreshTtlSeconds(),
    );
    return true;
  }

  private refreshTtlSeconds(): number {
    return toSeconds(
      this.config.get<string>(
        'JWT_REFRESH_EXPIRATION',
        DEFAULT_REFRESH_EXPIRATION,
      ),
    );
  }

  async refreshToken(token: string): Promise<AuthToken> {
    let claims: SignedJwtPayload;
    try {
      claims = this.jwtService.verify<SignedJwtPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (claims.typ !== 'refresh') {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Tokens issued before jti existed cannot be tracked, so they are refused.
    if (!claims.jti) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // NX makes redeeming atomic: of two concurrent uses only one gets 'OK'.
    const firstUse = await this.redis.set(
      usedRefreshKey(claims.jti),
      '1',
      'EX',
      this.refreshTtlSeconds(),
      'NX',
    );
    if (!firstUse) {
      // A spent token came back: it may have leaked, so end the whole session.
      await this.logout(claims);
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // A valid signature is not enough: the account must still exist and still
    // be on the token's version, and the new claims come from the row, so a
    // role or mustChangePassword change cannot survive a refresh.
    const payload = await this.validatePayload(claims);
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Same session id: refreshing must not shake off a logout.
    return this.generateTokens(payload, payload.sid);
  }

  async changePassword(
    accountId: number,
    entityType: EntityType,
    input: ChangePasswordInput,
  ): Promise<AuthToken> {
    const { currentPassword, newPassword } = input;

    const account = await this.findAccount(accountId, entityType);
    if (!account) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    // Forbidden, not unauthenticated: the session is valid, the typed password
    // is not. Clients need the two apart to say which one to fix.
    const isValid = await verify(currentPassword, account.passwordHash);
    if (!isValid) {
      throw new ForbiddenException('Invalid current password');
    }

    const passwordHash = await hash(newPassword, 10);
    const salt = passwordHash.substring(0, 29);
    // The bump revokes every token issued before the change — sessions on
    // other devices included. The fresh pair below keeps this one alive, and
    // carries the cleared mustChangePassword claim.
    const revokeOlderTokens = { tokenVersion: { increment: 1 } };

    if (entityType === 'user') {
      const user = await this.prisma.user.update({
        where: { id: accountId },
        data: {
          passwordHash,
          salt,
          mustChangePassword: false,
          ...revokeOlderTokens,
        },
      });
      return this.generateTokens(toUserClaims(user));
    }

    const operator = await this.prisma.operator.update({
      where: { id: accountId },
      data: { passwordHash, salt, ...revokeOlderTokens },
    });
    return this.generateTokens(toOperatorClaims(operator));
  }

  /**
   * Called on every authenticated request (and on refresh): the token only
   * says who the account was, the row says who it is now.
   */
  async validatePayload(claims: JwtPayload): Promise<JwtPayload | null> {
    // A token with no session id predates sessions and could never be logged
    // out, so it is not accepted.
    if (!claims.sid) return null;
    if (await this.redis.exists(revokedSessionKey(claims.sid))) return null;

    const account = await this.findAccount(claims.sub, claims.entityType);
    if (!account || account.claims.tokenVersion !== claims.tokenVersion) {
      return null;
    }
    return { ...account.claims, sid: claims.sid };
  }

  private async findAccount(
    id: number,
    entityType: EntityType,
  ): Promise<{ claims: AccountClaims; passwordHash: string } | null> {
    if (entityType === 'user') {
      const user = await this.prisma.user.findUnique({
        where: { id, deletedAt: null, active: true },
      });
      return user
        ? { claims: toUserClaims(user), passwordHash: user.passwordHash }
        : null;
    }

    const operator = await this.prisma.operator.findUnique({
      where: { id, deletedAt: null },
    });
    return operator
      ? {
          claims: toOperatorClaims(operator),
          passwordHash: operator.passwordHash,
        }
      : null;
  }

  /**
   * Counts one failed attempt for this key in the current window. SET NX EX and INCR run in one MULTI, so the window
   * starts at the first attempt and the counter can never be left without a
   * TTL (which would lock the key out for good).
   */
  private async recordFailedLogin(key: string): Promise<void> {
    const results = await this.redis
      .multi()
      .set(key, 0, 'EX', LOGIN_ATTEMPT_WINDOW_SECONDS, 'NX')
      .incr(key)
      .exec();
    const [error] = results?.[1] ?? [];
    if (error) throw error;
  }

  private async resolveCredentials(
    email: string,
  ): Promise<{ claims: AccountClaims; passwordHash: string } | null> {
    const user = await this.prisma.user.findUnique({
      where: { email, deletedAt: null, active: true },
    });

    if (user) {
      return { claims: toUserClaims(user), passwordHash: user.passwordHash };
    }

    const operator = await this.prisma.operator.findUnique({
      where: { email, deletedAt: null },
    });

    if (operator) {
      return {
        claims: toOperatorClaims(operator),
        passwordHash: operator.passwordHash,
      };
    }

    return null;
  }

  /**
   * Signs an access/refresh pair that share a session id: a new one by
   * default, or the caller's when it is continuing an existing session.
   */
  private generateTokens(
    claims: AccountClaims,
    sid: string = randomUUID(),
  ): AuthToken {
    const payload: JwtPayload = { ...claims, sid };

    const accessToken = this.jwtService.sign(
      { ...payload, typ: 'access' },
      {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
        expiresIn: this.config.get<string>('JWT_EXPIRATION', '15m'),
      },
    );

    const refreshToken = this.jwtService.sign(
      { ...payload, typ: 'refresh', jti: randomUUID() },
      {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRATION', '7d'),
      },
    );

    return {
      accessToken,
      refreshToken,
      entityType: payload.entityType,
      role: payload.role,
      mustChangePassword: payload.mustChangePassword ?? false,
    };
  }
}
