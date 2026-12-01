import { HttpStatus, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { GqlThrottlerGuard } from './common/guards/gql-throttler.guard';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';

import { ThrottlerModule } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { LoggerModule } from 'nestjs-pino';
import { join } from 'path';
import { redisInsStore } from 'cache-manager-ioredis-yet';
import { ThrottlerStorageRedisService } from 'nestjs-throttler-storage-redis';
import { trace, context } from '@opentelemetry/api';

import { depthLimit, resolveMaxDepth } from './common/graphql/depth-limit.rule';
import {
  resolveMaxRootFields,
  rootFieldLimit,
} from './common/graphql/root-field-limit.rule';
import { PrismaModule } from './infrastructure/database/prisma.module';
import { RedisModule } from './infrastructure/cache/redis.module';
import { RedisService } from './infrastructure/cache/redis.service';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { OperatorModule } from './operator/operator.module';
import { PublicationTypeModule } from './publication-type/publication-type.module';
import { AuthorModule } from './author/author.module';
import { PublicationModule } from './publication/publication.module';
import { StorageModule } from './storage/storage.module';
import { CopyModule } from './copy/copy.module';
import { LoanModule } from './loan/loan.module';
import { ReturnModule } from './return/return.module';
import { HealthModule } from './health/health.module';
import { StatsModule } from './stats/stats.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        pinoHttp: {
          level: config.get<string>('LOG_LEVEL', 'info'),
          base: {
            service: config.get<string>('APP_NAME', 'aldeia-dos-livros'),
            version: config.get<string>('API_VERSION', 'v0.0.1'),
          },
          mixin() {
            const span = trace.getSpan(context.active());
            return { traceId: span?.spanContext().traceId };
          },
          autoLogging: {
            ignore: (req: { url?: string }) =>
              req.url === '/health' || req.url === '/metrics',
          },
          serializers: {
            req: (req: {
              method: string;
              url: string;
              headers: Record<string, string>;
            }) => ({
              method: req.method,
              path: req.url,
              host: req.headers.host,
            }),
            res: (res: { statusCode: number }) => ({
              statusCode: res.statusCode,
            }),
          },
        },
      }),
      inject: [ConfigService],
    }),

    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      introspection: process.env.GRAPHQL_INTROSPECTION === 'true',
      // Its own flag: turning introspection on used to turn CSRF prevention
      // off with it, which is two unrelated decisions on one switch.
      csrfPrevention: process.env.GRAPHQL_CSRF_PREVENTION !== 'false',
      // No type currently points back at an ancestor, so depth is already
      // bounded at about 6. This keeps the ceiling in place once one does —
      // Publication.copies or User.loans would be natural to add, and either
      // makes arbitrarily deep queries possible. The app's own deepest query
      // is 5 levels.
      validationRules: [
        depthLimit(resolveMaxDepth(process.env.GRAPHQL_MAX_DEPTH)),
        // Depth says nothing about width: hundreds of aliases of one list
        // query would exhaust the database pool.
        rootFieldLimit(
          resolveMaxRootFields(process.env.GRAPHQL_MAX_ROOT_FIELDS),
        ),
      ],
      context: ({ req }: { req: Request }) => ({ req }),
      // Nest only maps 400/401/403/422 to GraphQL codes and reports any other
      // HttpException as INTERNAL_SERVER_ERROR, with the real status left in
      // extensions.status. Name the code after that status instead (e.g.
      // NOT_FOUND, TOO_MANY_REQUESTS) so clients can tell them apart.
      formatError: (formattedError) => {
        const { code, status } = formattedError.extensions ?? {};
        const statusName =
          typeof status === 'number' ? HttpStatus[status] : undefined;
        if (code !== 'INTERNAL_SERVER_ERROR' || !statusName) {
          return formattedError;
        }
        return {
          ...formattedError,
          message: formattedError.message,
          extensions: { ...formattedError.extensions, code: statusName },
        };
      },
    }),

    // GqlThrottlerGuard is global (APP_GUARD) and counts per root field, so
    // each alias is one hit. Like before, it only limits when
    // INTERNAL_PROXY_SECRET is set and a client IP can be attributed; without
    // that every visitor behind the proxy would share one bucket.
    ThrottlerModule.forRootAsync({
      inject: [RedisService],
      useFactory: (redis: RedisService) => ({
        throttlers: [
          {
            // Milliseconds since @nestjs/throttler v5 — a bare 60 here meant
            // a 60ms window, which no burst could ever exceed.
            ttl: parseInt(process.env.THROTTLE_TTL ?? '60000', 10),
            limit: parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
          },
        ],
        storage: new ThrottlerStorageRedisService(redis),
      }),
    }),

    CacheModule.registerAsync({
      isGlobal: true,
      inject: [RedisService],
      // Reuse the single ioredis connection managed by RedisModule instead of
      // opening a second one just for the cache.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      useFactory: (redis: RedisService) => ({
        store: redisInsStore(redis, { ttl: 30_000 }) as any,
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
    StorageModule,
    CopyModule,
    LoanModule,
    ReturnModule,
    HealthModule,
    StatsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: GqlThrottlerGuard },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
