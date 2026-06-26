import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ThrottlerModule } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { join } from 'path';
import * as redisStore from 'cache-manager-ioredis-yet';
import { ThrottlerStorageRedisService } from 'nestjs-throttler-storage-redis';

import { PrismaModule } from './infrastructure/database/prisma.module';
import { RedisModule } from './infrastructure/cache/redis.module';
import { RedisService } from './infrastructure/cache/redis.service';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { OperatorModule } from './operator/operator.module';
import { PublicationTypeModule } from './publication-type/publication-type.module';
import { AuthorModule } from './author/author.module';
import { PublicationModule } from './publication/publication.module';
import { CopyModule } from './copy/copy.module';
import { LoanModule } from './loan/loan.module';
import { ReturnModule } from './return/return.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      playground: process.env.NODE_ENV !== 'production',
      context: ({ req }: { req: Request }) => ({ req }),
    }),

    ThrottlerModule.forRootAsync({
      inject: [RedisService],
      useFactory: (redis: RedisService) => ({
        throttlers: [
          {
            ttl: parseInt(process.env.THROTTLE_TTL ?? '60', 10),
            limit: parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
          },
        ],
        storage: new ThrottlerStorageRedisService(redis),
      }),
    }),

    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        store: redisStore,
        host: config.get<string>('REDIS_HOST', 'localhost'),
        port: config.get<number>('REDIS_PORT', 6379),
        password: config.get<string>('REDIS_PASSWORD') || undefined,
        ttl: 30,
      }),
    }),

    PrismaModule,
    RedisModule,
    AuthModule,
    UserModule,
    OperatorModule,
    PublicationTypeModule,
    AuthorModule,
    PublicationModule,
    CopyModule,
    LoanModule,
    ReturnModule,
  ],
})
export class AppModule {}
