import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService
  extends Redis
  implements OnModuleInit, OnModuleDestroy
{
  // NOTE: `config` is intentionally NOT stored as a field — ioredis already
  // exposes a public `config` member and a subclass property would shadow it.
  constructor(config: ConfigService) {
    super({
      host: config.get<string>('REDIS_HOST', 'localhost'),
      port: config.get<number>('REDIS_PORT', 6379),
      password: config.get<string>('REDIS_PASSWORD') || undefined,
      lazyConnect: true,
      // Fail fast when Redis is down; the default retryStrategy still reconnects in the background.
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      commandTimeout: config.get<number>('REDIS_COMMAND_TIMEOUT_MS', 1000),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.quit();
  }
}
