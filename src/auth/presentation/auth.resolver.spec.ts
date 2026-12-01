import { Test, TestingModule } from '@nestjs/testing';
import { AuthResolver } from './auth.resolver';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../application/auth.service';

const mockAuthService = {
  login: jest.fn(),
  refreshToken: jest.fn(),
};

describe('AuthResolver', () => {
  let resolver: AuthResolver;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthResolver,
        { provide: AuthService, useValue: mockAuthService },
        { provide: ConfigService, useValue: { get: jest.fn() } },
      ],
    }).compile();

    resolver = module.get<AuthResolver>(AuthResolver);
  });

  describe('login', () => {
    it('should call auth service and return tokens', async () => {
      const tokens = {
        accessToken: 'access',
        refreshToken: 'refresh',
        entityType: 'user',
        role: 'STUDENT',
      };
      mockAuthService.login.mockResolvedValue(tokens);

      const result = await resolver.login(
        { email: 'u@test.com', password: 'pass' },
        { headers: {}, ip: '203.0.113.7' },
      );

      expect(mockAuthService.login).toHaveBeenCalledWith(
        'u@test.com',
        'pass',
        '203.0.113.7',
      );
      expect(result).toEqual(tokens);
    });
  });

  describe('refreshToken', () => {
    it('should call auth service with the provided token', async () => {
      const tokens = {
        accessToken: 'new_access',
        refreshToken: 'new_refresh',
        entityType: 'user',
        role: 'STUDENT',
      };
      mockAuthService.refreshToken.mockResolvedValue(tokens);

      const result = await resolver.refreshToken('old_refresh_token');

      expect(mockAuthService.refreshToken).toHaveBeenCalledWith(
        'old_refresh_token',
      );
      expect(result).toEqual(tokens);
    });
  });
});
