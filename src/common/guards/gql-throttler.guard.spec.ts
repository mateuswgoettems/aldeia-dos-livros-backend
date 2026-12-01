import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { GqlThrottlerGuard } from './gql-throttler.guard';

const SECRET = 'shared-with-the-frontend';

function guardWith(secret: string | undefined = SECRET) {
  const config = { get: () => secret } as never;
  return new GqlThrottlerGuard([], {} as never, {} as never, config);
}

/** Passing `undefined` to guardWith would fall back to its default. */
function guardWithoutSecret() {
  const config = { get: () => undefined } as never;
  return new GqlThrottlerGuard([], {} as never, {} as never, config);
}

/** A GraphQL execution context: the request lives in the GraphQL context. */
function gqlContext(req: Record<string, unknown>): ExecutionContext {
  return {
    getType: () => 'graphql',
    getArgs: () => [undefined, undefined, { req }, undefined],
    getArgByIndex: (index: number) => [undefined, undefined, { req }][index],
    getClass: () => ({}),
    getHandler: () => ({}),
  } as unknown as ExecutionContext;
}

describe('GqlThrottlerGuard', () => {
  it('skips non-GraphQL contexts such as /health', async () => {
    const ctx = { getType: () => 'http' } as unknown as ExecutionContext;

    await expect(guardWith()['shouldSkip'](ctx)).resolves.toBe(true);
  });

  it('finds the request in the GraphQL context, where switchToHttp has none', () => {
    const res = { header: jest.fn() };
    const req = { headers: {}, ip: '198.51.100.4', res };

    const found = guardWith()['getRequestResponse'](gqlContext(req));

    expect(found.req).toBe(req);
    // The throttler writes Retry-After on the response, and the GraphQL
    // context only carries the request — Express hangs the response off it.
    expect(found.res).toBe(res);
  });

  it('counts a direct caller by its own address', async () => {
    const req = { headers: {}, ip: '198.51.100.4' };

    await expect(guardWith()['getTracker'](req)).resolves.toBe('198.51.100.4');
  });

  it('counts a proxied visitor by the address the frontend forwarded', async () => {
    const req = {
      headers: { 'x-internal-secret': SECRET, 'x-client-ip': '203.0.113.9' },
      ip: '10.0.0.7',
    };

    await expect(guardWith()['getTracker'](req)).resolves.toBe('203.0.113.9');
  });

  it('skips the request when the caller cannot be identified', async () => {
    // The frontend proxied this one but forwarded no address. Counting it
    // would count every visitor as the frontend itself.
    const req = { headers: { 'x-internal-secret': SECRET }, ip: '10.0.0.7' };

    await expect(guardWith()['shouldSkip'](gqlContext(req))).resolves.toBe(
      true,
    );
  });

  it('refuses with a code clients can read, not a server error', async () => {
    // ThrottlerException carries a string body, which the Apollo driver does
    // not recognise as an HTTP error — it reached clients as
    // INTERNAL_SERVER_ERROR.
    const error: unknown = await guardWith()
      ['throwThrottlingException']()
      .catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
    expect((error as HttpException).getResponse()).toMatchObject({
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
    });
  });

  it('limits nothing while no shared secret is configured', async () => {
    // The frontend cannot forward a visitor's address without the secret, so
    // every call it proxies would count as one caller — a whole site sharing
    // one bucket.
    const req = { headers: {}, ip: '198.51.100.4' };

    await expect(
      guardWithoutSecret()['shouldSkip'](gqlContext(req)),
    ).resolves.toBe(true);
  });

  it('does not skip a request it can attribute', async () => {
    const req = { headers: {}, ip: '198.51.100.4' };

    await expect(guardWith()['shouldSkip'](gqlContext(req))).resolves.toBe(
      false,
    );
  });
});
