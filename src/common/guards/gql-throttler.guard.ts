import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import {
  ThrottlerGuard,
  ThrottlerModuleOptions,
  ThrottlerStorage,
} from '@nestjs/throttler';
import { resolveClientIp } from '../security/client-ip';

type GraphQLRequest = {
  headers: Record<string, string | string[] | undefined>;
  ip?: string;
  res?: Record<string, unknown>;
};

/**
 * The throttler for a GraphQL API.
 *
 * Two things the stock guard gets wrong here. It reads the request from
 * `switchToHttp()`, which is empty under GraphQL, so it would count nothing;
 * and it counts by connection address, which for anything the Next.js server
 * proxies is the frontend, not the visitor.
 */
@Injectable()
export class GqlThrottlerGuard extends ThrottlerGuard {
  constructor(
    options: ThrottlerModuleOptions,
    storageService: ThrottlerStorage,
    reflector: Reflector,
    private readonly config: ConfigService,
  ) {
    super(options, storageService, reflector);
  }

  protected getRequestResponse(context: ExecutionContext): {
    req: Record<string, unknown>;
    res: Record<string, unknown>;
  } {
    const { req } = GqlExecutionContext.create(context).getContext<{
      req: GraphQLRequest;
    }>();
    // The GraphQL context carries only the request; Express hangs the
    // response off it, and the throttler needs one to write Retry-After.
    return { req, res: req.res ?? {} };
  }

  /**
   * True means "do not count this one". It happens when the caller cannot be
   * attributed — a trusted proxy that forwarded no address. Counting it would
   * put every visitor behind that proxy in one bucket, and the first burst
   * would lock all of them out.
   */
  protected async shouldSkip(context: ExecutionContext): Promise<boolean> {
    // As a global guard it also sees HTTP routes (/health, /metrics), which
    // have no GraphQL context to read a request from.
    if (context.getType<GqlContextType>() !== 'graphql') return true;

    // Without the shared secret the frontend cannot prove which visitor it is
    // calling for, so every call it proxies looks like one caller. Limiting
    // by address is off entirely until the secret exists, rather than on and
    // counting a whole site as one visitor.
    if (!this.config.get<string>('INTERNAL_PROXY_SECRET')) return true;

    const { req } = this.getRequestResponse(context);
    return this.clientIpOf(req) === null;
  }

  protected getTracker(req: Record<string, unknown>): Promise<string> {
    // shouldSkip already turned away the requests with no address.
    return Promise.resolve(this.clientIpOf(req) ?? 'unattributed');
  }

  /**
   * ThrottlerException is built from a plain string, so its `response` has no
   * statusCode and the Apollo driver does not recognise it as an HTTP error —
   * clients were told INTERNAL_SERVER_ERROR. Thrown with a body, it reaches
   * them as TOO_MANY_REQUESTS, the same code the login lockout uses.
   */
  protected async throwThrottlingException(): Promise<void> {
    throw new HttpException(
      HttpException.createBody(
        'Too many requests. Try again later.',
        'Too Many Requests',
        HttpStatus.TOO_MANY_REQUESTS,
      ),
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  private clientIpOf(req: Record<string, unknown>): string | null {
    return resolveClientIp(
      req as GraphQLRequest,
      this.config.get<string>('INTERNAL_PROXY_SECRET'),
    );
  }
}
