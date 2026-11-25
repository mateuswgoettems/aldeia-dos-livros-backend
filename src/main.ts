import './observability';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { resolveCorsOrigin } from './common/config/cors-origin';
import { resolveTrustProxyHops } from './common/security/client-ip';
import { assertAddressLimitingConfigured } from './common/security/address-limiting';
import { shutdownAll } from './observability';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: false });

  const pino = app.get(Logger);
  app.useLogger(pino);

  const config = app.get(ConfigService);

  // Behind a proxy the connection address is the proxy's. Express only walks
  // X-Forwarded-For as far as it is told to, and the deployment is what knows
  // how many hops there are — guessing here would attribute every request to
  // the same place. See src/common/security/client-ip.ts.
  const trustProxyHops = resolveTrustProxyHops(
    config.get<string>('TRUST_PROXY_HOPS'),
    config.get<string>('NODE_ENV'),
  );
  app.getHttpAdapter().getInstance().set('trust proxy', trustProxyHops);

  // A control that is off should say so, loudly, instead of looking on.
  assertAddressLimitingConfigured({
    secret: config.get<string>('INTERNAL_PROXY_SECRET'),
    nodeEnv: config.get<string>('NODE_ENV'),
    warn: (message) => pino.warn(message),
  });

  app.enableCors({
    origin: resolveCorsOrigin(
      config.get<string>('CORS_ORIGINS'),
      config.get<string>('NODE_ENV'),
    ),
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  ['SIGINT', 'SIGTERM', 'SIGHUP'].forEach((sig) =>
    process.on(
      sig as NodeJS.Signals,
      () =>
        void gracefulShutdown(app, shutdownAll, pino, sig).finally(() =>
          process.exit(0),
        ),
    ),
  );

  process.on('uncaughtException', (err) => {
    pino.error(err, 'Uncaught exception');
    void app.close().finally(() => process.exit(1));
  });

  process.on('unhandledRejection', (reason) => {
    pino.error({ reason }, 'Unhandled promise rejection');
    void app.close().finally(() => process.exit(1));
  });

  const port = config.get<number>('PORT', 3000);

  await app.listen(port, '0.0.0.0');
  pino.log(`Aldeia dos Livros API listening on port ${port}`);
}

async function gracefulShutdown(
  app: { close(): Promise<void> },
  shutdownObs: () => Promise<void>,
  logger: Logger,
  signal: string,
): Promise<void> {
  logger.log(`Received ${signal}, shutting down gracefully`);
  await app.close();
  await shutdownObs();
}

void bootstrap();
