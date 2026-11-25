import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../application/auth.service';
import { SignedJwtPayload } from '../domain/auth-payload.interface';
import { JwtStrategy } from './jwt.strategy';

const config = (secrets: Record<string, string>) =>
  ({ getOrThrow: (key: string) => secrets[key] }) as unknown as ConfigService;

const payload: SignedJwtPayload = {
  sub: 1,
  email: 'user@test.com',
  role: 'STUDENT',
  entityType: 'user',
  tokenVersion: 0,
  sid: 'sid',
  typ: 'access',
};

describe('JwtStrategy', () => {
  const validatePayload = jest.fn();
  const authService = { validatePayload } as unknown as AuthService;
  const strategy = new JwtStrategy(
    config({ JWT_SECRET: 'a', JWT_REFRESH_SECRET: 'b' }),
    authService,
  );

  beforeEach(() => validatePayload.mockReset());

  it('refuses to boot when both secrets are equal', () => {
    expect(
      () =>
        new JwtStrategy(
          config({ JWT_SECRET: 's', JWT_REFRESH_SECRET: 's' }),
          authService,
        ),
    ).toThrow('must be different');
  });

  it('accepts an access token', async () => {
    validatePayload.mockResolvedValue(payload);
    await expect(strategy.validate(payload)).resolves.toBe(payload);
  });

  it.each(['refresh', undefined])('rejects typ %s', async (typ) => {
    await expect(
      strategy.validate({ ...payload, typ } as unknown as SignedJwtPayload),
    ).rejects.toThrow(UnauthorizedException);
    expect(validatePayload).not.toHaveBeenCalled();
  });
});
