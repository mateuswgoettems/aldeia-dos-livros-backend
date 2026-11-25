import { Test, TestingModule } from '@nestjs/testing';
import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { hashSync } from '@node-rs/bcrypt';
import { AuthService } from './auth.service';
import { JwtPayload } from '../domain/auth-payload.interface';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/cache/redis.service';
import { UserService } from '../../user/application/user.service';
import { Prisma, UserRole } from '@prisma/client';

const mockPrisma = {
  user: { findUnique: jest.fn(), update: jest.fn() },
  operator: { findUnique: jest.fn(), update: jest.fn() },
};

const mockRedisMulti = {
  set: jest.fn().mockReturnThis(),
  incr: jest.fn().mockReturnThis(),
  exec: jest.fn(),
};

const mockRedis = {
  multi: jest.fn(() => mockRedisMulti),
  get: jest.fn(),
  del: jest.fn(),
  set: jest.fn(),
  exists: jest.fn(),
};

const IP = '203.0.113.7';

/** Makes the counter read as `failures` failed logins already in the window. */
function givenFailedLogins(failures: number) {
  mockRedis.get.mockResolvedValue(String(failures));
}

const mockUserService = {
  create: jest.fn(),
};

const mockJwtService = {
  sign: jest.fn().mockReturnValue('signed_token'),
  verify: jest.fn(),
};

const mockConfig = {
  getOrThrow: jest.fn((key: string) => `${key}_value`),
  get: jest.fn((key: string) =>
    key === 'JWT_REFRESH_EXPIRATION' ? '7d' : '15m',
  ),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    givenFailedLogins(0);
    mockRedisMulti.exec.mockResolvedValue([
      [null, 'OK'],
      [null, 1],
    ]);
    mockRedis.exists.mockResolvedValue(0);
    mockRedis.set.mockResolvedValue('OK');
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfig },
        { provide: UserService, useValue: mockUserService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    const passwordHash = hashSync('password123', 10);

    it('only looks up active users and rejects inactive ones generically', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.operator.findUnique.mockResolvedValue(null);

      await expect(
        service.login('user@test.com', 'password123', IP),
      ).rejects.toThrow('Invalid credentials');
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'user@test.com', deletedAt: null, active: true },
      });
    });

    it('should return tokens when user credentials are valid', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        passwordHash,
        deletedAt: null,
      });

      const result = await service.login('user@test.com', 'password123', IP);

      expect(result.accessToken).toBe('signed_token');
      expect(result.refreshToken).toBe('signed_token');
      expect(result.entityType).toBe('user');
      expect(result.role).toBe(UserRole.STUDENT);
    });

    it('should return tokens when operator credentials are valid', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.operator.findUnique.mockResolvedValue({
        id: 1,
        email: 'op@test.com',
        passwordHash,
        deletedAt: null,
      });

      const result = await service.login('op@test.com', 'password123', IP);

      expect(result.entityType).toBe('operator');
      expect(result.role).toBe('OPERATOR');
    });

    it('returns mustChangePassword=true and signs it into the JWT for a provisional user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        passwordHash,
        mustChangePassword: true,
        deletedAt: null,
      });

      const result = await service.login('user@test.com', 'password123', IP);

      expect(result.mustChangePassword).toBe(true);
      expect(mockJwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ mustChangePassword: true }),
        expect.anything(),
      );
    });

    it('starts a session of its own, so logging out elsewhere does not log this one out', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        passwordHash,
        tokenVersion: 0,
        deletedAt: null,
      });

      await service.login('user@test.com', 'password123', IP);
      await service.login('user@test.com', 'password123', IP);

      const sessionIds = mockJwtService.sign.mock.calls.map(
        ([payload]: [{ sid: string }]) => payload.sid,
      );
      expect(sessionIds.every((sid) => typeof sid === 'string' && sid)).toBe(
        true,
      );
      expect(new Set(sessionIds).size).toBe(2);
    });

    it("signs the account's token version into the tokens", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        passwordHash,
        tokenVersion: 7,
        deletedAt: null,
      });

      await service.login('user@test.com', 'password123', IP);

      expect(mockJwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ tokenVersion: 7 }),
        expect.anything(),
      );
    });

    it('returns mustChangePassword=false for operators', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.operator.findUnique.mockResolvedValue({
        id: 1,
        email: 'op@test.com',
        passwordHash,
        deletedAt: null,
      });

      const result = await service.login('op@test.com', 'password123', IP);

      expect(result.mustChangePassword).toBe(false);
    });

    it('should throw UnauthorizedException when email is not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.operator.findUnique.mockResolvedValue(null);

      await expect(service.login('nope@test.com', 'pw', IP)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when password is wrong', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        passwordHash,
        deletedAt: null,
      });

      await expect(
        service.login('user@test.com', 'wrong_password', IP),
      ).rejects.toThrow(UnauthorizedException);
    });

    describe('attempt limit', () => {
      const validUser = {
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        passwordHash,
        deletedAt: null,
      };

      it('counts failures per lowercased email and IP in a window that expires', async () => {
        mockPrisma.user.findUnique.mockResolvedValue(null);
        mockPrisma.operator.findUnique.mockResolvedValue(null);

        await expect(service.login('Nope@Test.com', 'pw', IP)).rejects.toThrow(
          UnauthorizedException,
        );

        const key = `auth:login-attempts:nope@test.com:${IP}`;
        expect(mockRedisMulti.set).toHaveBeenCalledWith(
          key,
          0,
          'EX',
          15 * 60,
          'NX',
        );
        expect(mockRedisMulti.incr).toHaveBeenCalledWith(key);
      });

      it('falls back to an unattributed bucket per email without an IP', async () => {
        mockPrisma.user.findUnique.mockResolvedValue(validUser);

        await expect(
          service.login('user@test.com', 'wrong_password', null),
        ).rejects.toThrow(UnauthorizedException);

        expect(mockRedis.get).toHaveBeenCalledWith(
          'auth:login-attempts:user@test.com:unattributed',
        );
        expect(mockRedisMulti.incr).toHaveBeenCalledWith(
          'auth:login-attempts:user@test.com:unattributed',
        );
      });

      it('does not count successful logins', async () => {
        mockPrisma.user.findUnique.mockResolvedValue(validUser);

        await service.login('user@test.com', 'password123', IP);

        expect(mockRedisMulti.incr).not.toHaveBeenCalled();
      });

      it('still allows the sixth try after five failures are not yet recorded', async () => {
        givenFailedLogins(4);
        mockPrisma.user.findUnique.mockResolvedValue(validUser);

        const result = await service.login('user@test.com', 'password123', IP);

        expect(result.accessToken).toBe('signed_token');
      });

      it('rejects with 429 after five failures from the same email+IP, even with the right password, without looking up the account', async () => {
        givenFailedLogins(5);
        mockPrisma.user.findUnique.mockResolvedValue(validUser);

        const error: unknown = await service
          .login('user@test.com', 'password123', IP)
          .catch((err: unknown) => err);

        expect(error).toBeInstanceOf(HttpException);
        expect((error as HttpException).getStatus()).toBe(
          HttpStatus.TOO_MANY_REQUESTS,
        );
        expect(mockPrisma.user.findUnique).not.toHaveBeenCalled();
      });

      it('lets the right password in from another IP while one IP is locked out', async () => {
        const lockedKey = 'auth:login-attempts:user@test.com:198.51.100.9';
        mockRedis.get.mockImplementation((key: string) =>
          Promise.resolve(key === lockedKey ? '6' : null),
        );
        mockPrisma.user.findUnique.mockResolvedValue(validUser);

        await expect(
          service.login('user@test.com', 'password123', '198.51.100.9'),
        ).rejects.toThrow(HttpException);
        const result = await service.login('user@test.com', 'password123', IP);

        expect(result.accessToken).toBe('signed_token');
      });

      it('resets the email+IP counter after a successful login', async () => {
        mockPrisma.user.findUnique.mockResolvedValue(validUser);

        await service.login('User@Test.com', 'password123', IP);

        expect(mockRedis.del).toHaveBeenCalledWith(
          `auth:login-attempts:user@test.com:${IP}`,
        );
      });

      it('keeps the counter after a failed login', async () => {
        mockPrisma.user.findUnique.mockResolvedValue(validUser);

        await expect(
          service.login('user@test.com', 'wrong_password', IP),
        ).rejects.toThrow(UnauthorizedException);

        expect(mockRedis.del).not.toHaveBeenCalled();
      });
    });
  });

  describe('logout', () => {
    const session = {
      sub: 1,
      email: 'user@test.com',
      role: UserRole.STUDENT,
      entityType: 'user' as const,
      tokenVersion: 1,
      sid: 'session-abc',
    };

    it('revokes the session for as long as its refresh token could live', async () => {
      await service.logout(session);

      expect(mockRedis.set).toHaveBeenCalledWith(
        'auth:revoked-session:session-abc',
        '1',
        'EX',
        7 * 24 * 60 * 60,
      );
    });

    it('stops the revoked session from validating, leaving the account alone', async () => {
      mockRedis.exists.mockResolvedValue(1);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: false,
        tokenVersion: 1,
        deletedAt: null,
      });

      expect(await service.validatePayload(session)).toBeNull();
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
    });

    it('rejects a token that carries no session id', async () => {
      const legacyToken: Partial<JwtPayload> = { ...session };
      delete legacyToken.sid;

      expect(
        await service.validatePayload(legacyToken as JwtPayload),
      ).toBeNull();
    });
  });

  describe('refreshToken', () => {
    const claims = {
      sub: 1,
      email: 'user@test.com',
      role: UserRole.STUDENT,
      entityType: 'user',
      tokenVersion: 2,
      sid: 'session-abc',
      jti: 'jti-1',
      typ: 'refresh',
    };
    const account = {
      id: 1,
      email: 'user@test.com',
      role: UserRole.STUDENT,
      mustChangePassword: false,
      tokenVersion: 2,
      deletedAt: null,
    };

    it('should return new tokens for a valid refresh token', async () => {
      mockJwtService.verify.mockReturnValue(claims);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: false,
        tokenVersion: 2,
        deletedAt: null,
      });

      const result = await service.refreshToken('valid_refresh_token');

      expect(result.accessToken).toBe('signed_token');
    });

    it('keeps the session id, so a logout still reaches the refreshed pair', async () => {
      mockJwtService.verify.mockReturnValue(claims);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: false,
        tokenVersion: 2,
        deletedAt: null,
      });

      await service.refreshToken('valid_refresh_token');

      expect(mockJwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ sid: 'session-abc' }),
        expect.anything(),
      );
    });

    it('takes mustChangePassword from the account, not from the old token', async () => {
      mockJwtService.verify.mockReturnValue({
        ...claims,
        mustChangePassword: false,
      });
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: true,
        tokenVersion: 2,
        deletedAt: null,
      });

      const result = await service.refreshToken('valid_refresh_token');

      expect(result.mustChangePassword).toBe(true);
      expect(mockJwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ mustChangePassword: true }),
        expect.anything(),
      );
    });

    it('rejects a refresh token whose version the account has moved past', async () => {
      mockJwtService.verify.mockReturnValue(claims);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: false,
        tokenVersion: 3,
        deletedAt: null,
      });

      await expect(service.refreshToken('stale_token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('looks up only active users when refreshing', async () => {
      mockJwtService.verify.mockReturnValue(claims);
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.refreshToken('t')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: claims.sub, deletedAt: null, active: true },
      });
    });

    it('rejects a refresh token for an account that no longer exists', async () => {
      mockJwtService.verify.mockReturnValue(claims);
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.refreshToken('orphan_token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('marks the jti used with SET NX for the refresh lifetime', async () => {
      mockJwtService.verify.mockReturnValue(claims);
      mockPrisma.user.findUnique.mockResolvedValue(account);

      await service.refreshToken('valid_refresh_token');

      expect(mockRedis.set).toHaveBeenCalledWith(
        'auth:used-refresh:jti-1',
        '1',
        'EX',
        604800,
        'NX',
      );
    });

    it('rejects a reused refresh token and revokes its session', async () => {
      mockJwtService.verify.mockReturnValue(claims);
      mockPrisma.user.findUnique.mockResolvedValue(account);
      mockRedis.set.mockResolvedValueOnce(null);

      await expect(service.refreshToken('used_token')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(mockRedis.set).toHaveBeenCalledWith(
        'auth:revoked-session:session-abc',
        '1',
        'EX',
        604800,
      );
    });

    it('rejects a refresh token without a jti', async () => {
      mockJwtService.verify.mockReturnValue({ ...claims, jti: undefined });

      await expect(service.refreshToken('legacy_token')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(mockRedis.set).not.toHaveBeenCalled();
    });

    it('signs the refresh token with a fresh jti and the access token without', async () => {
      mockJwtService.verify.mockReturnValue(claims);
      mockPrisma.user.findUnique.mockResolvedValue(account);

      await service.refreshToken('valid_refresh_token');

      const [access, refresh] = mockJwtService.sign.mock.calls.map(
        (c) => c[0] as JwtPayload,
      );
      expect(access.jti).toBeUndefined();
      expect(refresh.jti).toEqual(expect.any(String));
      expect(refresh.jti).not.toBe('jti-1');
    });

    it('rejects an access token, even when it verifies', async () => {
      mockJwtService.verify.mockReturnValue({ ...claims, typ: 'access' });

      await expect(service.refreshToken('access_token')).rejects.toThrow(
        'Invalid or expired refresh token',
      );
      expect(mockRedis.set).not.toHaveBeenCalled();
    });

    it('rejects a token without typ', async () => {
      mockJwtService.verify.mockReturnValue({ ...claims, typ: undefined });

      await expect(service.refreshToken('old_token')).rejects.toThrow(
        'Invalid or expired refresh token',
      );
    });

    it('signs typ access and typ refresh', async () => {
      mockJwtService.verify.mockReturnValue(claims);
      mockPrisma.user.findUnique.mockResolvedValue(account);

      await service.refreshToken('valid_refresh_token');

      const [access, refresh] = mockJwtService.sign.mock.calls.map(
        (c) => (c[0] as { typ: string }).typ,
      );
      expect([access, refresh]).toEqual(['access', 'refresh']);
    });

    it('should throw UnauthorizedException for an invalid refresh token', async () => {
      mockJwtService.verify.mockImplementation(() => {
        throw new Error('invalid');
      });

      await expect(service.refreshToken('bad_token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('signUp', () => {
    const signUpInput = {
      cpf: '111.111.111-11',
      fullName: 'Novo Usuário',
      username: 'novo',
      email: 'novo@test.com',
      password: 'Secure@1',
    };

    it('creates a STUDENT account with a generated matricula and returns tokens', async () => {
      mockUserService.create.mockResolvedValue({
        id: 10,
        email: 'novo@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: false,
        tokenVersion: 0,
      });

      const result = await service.signUp(signUpInput);

      const input = mockUserService.create.mock.calls[0][0];
      expect(input.matricula).toMatch(/^A[0-9A-Z]+$/);
      expect(input.matricula.length).toBeLessThanOrEqual(10);
      expect(input.mustChangePassword).toBeUndefined();
      expect(result.accessToken).toBe('signed_token');
      expect(result.entityType).toBe('user');
      expect(result.mustChangePassword).toBe(false);
    });

    it('retries with a fresh matricula on unique collision', async () => {
      mockUserService.create
        .mockRejectedValueOnce(
          new Prisma.PrismaClientKnownRequestError('conflict', {
            code: 'P2002',
            clientVersion: 'test',
            meta: { target: ['matricula'] },
          }),
        )
        .mockResolvedValue({
          id: 10,
          email: 'novo@test.com',
          role: UserRole.STUDENT,
        });

      await service.signUp(signUpInput);

      expect(mockUserService.create).toHaveBeenCalledTimes(2);
    });

    it('does not retry a unique collision on another field', async () => {
      mockUserService.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('conflict', {
          code: 'P2002',
          clientVersion: 'test',
          meta: { target: ['email'] },
        }),
      );

      await expect(service.signUp(signUpInput)).rejects.toBeInstanceOf(
        Prisma.PrismaClientKnownRequestError,
      );
      expect(mockUserService.create).toHaveBeenCalledTimes(1);
    });

    it('propagates non-collision errors', async () => {
      mockUserService.create.mockRejectedValue(new Error('boom'));

      await expect(service.signUp(signUpInput)).rejects.toThrow('boom');
      expect(mockUserService.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('changePassword', () => {
    const passwordHash = hashSync('password123', 10);

    it('clears mustChangePassword and returns fresh tokens for users', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        passwordHash,
        mustChangePassword: true,
        deletedAt: null,
      });
      mockPrisma.user.update.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: false,
        tokenVersion: 4,
      });

      const result = await service.changePassword(1, 'user', {
        currentPassword: 'password123',
        newPassword: 'Newpass@1',
      });

      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ mustChangePassword: false }),
        }),
      );
      expect(result.accessToken).toBe('signed_token');
      expect(result.entityType).toBe('user');
      expect(result.mustChangePassword).toBe(false);
    });

    it('revokes the tokens issued before the change and signs the new version', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        passwordHash,
        mustChangePassword: false,
        tokenVersion: 3,
        deletedAt: null,
      });
      mockPrisma.user.update.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: false,
        tokenVersion: 4,
      });

      await service.changePassword(1, 'user', {
        currentPassword: 'password123',
        newPassword: 'Newpass@1',
      });

      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ tokenVersion: { increment: 1 } }),
        }),
      );
      expect(mockJwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ tokenVersion: 4 }),
        expect.anything(),
      );
    });

    it('returns fresh tokens for operators and revokes their older ones', async () => {
      mockPrisma.operator.findUnique.mockResolvedValue({
        id: 2,
        email: 'op@test.com',
        passwordHash,
        tokenVersion: 0,
        deletedAt: null,
      });
      mockPrisma.operator.update.mockResolvedValue({
        id: 2,
        email: 'op@test.com',
        tokenVersion: 1,
      });

      const result = await service.changePassword(2, 'operator', {
        currentPassword: 'password123',
        newPassword: 'Newpass@1',
      });

      expect(mockPrisma.operator.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ tokenVersion: { increment: 1 } }),
        }),
      );
      expect(result.entityType).toBe('operator');
      expect(result.role).toBe('OPERATOR');
      expect(result.mustChangePassword).toBe(false);
    });

    it('rejects an invalid current password as forbidden, not unauthenticated', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@test.com',
        role: UserRole.STUDENT,
        passwordHash,
        mustChangePassword: false,
        deletedAt: null,
      });

      // The session is fine, the typed password is not — a client has to be
      // able to tell that apart from a session that stopped being valid.
      await expect(
        service.changePassword(1, 'user', {
          currentPassword: 'wrong',
          newPassword: 'Newpass@1',
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
    });

    it('rejects a session whose account is gone as unauthenticated', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.changePassword(1, 'user', {
          currentPassword: 'password123',
          newPassword: 'Newpass@1',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('validatePayload', () => {
    const claims = {
      sub: 1,
      email: 'u@test.com',
      role: 'STUDENT',
      entityType: 'user' as const,
      tokenVersion: 1,
      sid: 'session-abc',
    };

    it('should return payload when user exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'u@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: false,
        tokenVersion: 1,
        deletedAt: null,
      });

      const result = await service.validatePayload(claims);

      expect(result).toEqual({ ...claims, mustChangePassword: false });
    });

    it('rebuilds the payload from the account instead of trusting the token', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'u@test.com',
        role: UserRole.STAFF,
        mustChangePassword: true,
        tokenVersion: 1,
        deletedAt: null,
      });

      const result = await service.validatePayload({
        ...claims,
        role: UserRole.STUDENT,
        mustChangePassword: false,
      });

      expect(result).toMatchObject({
        role: UserRole.STAFF,
        mustChangePassword: true,
      });
    });

    it('returns null for an inactive user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      expect(await service.validatePayload(claims)).toBeNull();
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: claims.sub, deletedAt: null, active: true },
      });
    });

    it('should return null when user is not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await service.validatePayload({
        ...claims,
        sub: 99,
        email: 'ghost@test.com',
      });

      expect(result).toBeNull();
    });

    it('returns null when the account has moved past the token version', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'u@test.com',
        role: UserRole.STUDENT,
        mustChangePassword: false,
        tokenVersion: 2,
        deletedAt: null,
      });

      const result = await service.validatePayload(claims);

      expect(result).toBeNull();
    });
  });
});
