import { HealthIndicatorService } from '@nestjs/terminus';
import { RedisHealthIndicator } from './redis.health';

describe('RedisHealthIndicator', () => {
  const build = (ping: jest.Mock) =>
    new RedisHealthIndicator(new HealthIndicatorService(), { ping } as never);

  it('is up when ping resolves', async () => {
    const res = await build(jest.fn().mockResolvedValue('PONG')).isHealthy(
      'redis',
    );
    expect(res).toEqual({ redis: { status: 'up' } });
  });

  it('is down when ping rejects', async () => {
    const res = await build(
      jest.fn().mockRejectedValue(new Error('timeout')),
    ).isHealthy('redis');
    expect(res).toEqual({ redis: { status: 'down', message: 'timeout' } });
  });
});
