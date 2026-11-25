import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

describe('RedisService (unreachable server)', () => {
  let redis: RedisService;

  beforeEach(() => {
    const values: Record<string, unknown> = {
      REDIS_HOST: '127.0.0.1',
      REDIS_PORT: 1,
    };
    const config = {
      get: (key: string, def?: unknown) => values[key] ?? def,
    } as unknown as ConfigService;
    redis = new RedisService(config);
    redis.on('error', () => undefined);
  });

  afterEach(() => {
    redis.disconnect();
  });

  it('rejects commands quickly instead of hanging', async () => {
    const result = await Promise.race([
      redis.get('x').then(
        () => 'resolved',
        () => 'rejected',
      ),
      new Promise((r) => setTimeout(() => r('hung'), 2000)),
    ]);
    expect(result).toBe('rejected');
  }, 5000);
});
