/**
 * Who is calling, for the purpose of limiting by address.
 *
 * Two kinds of caller reach this API: browsers, straight at `/graphql`, and
 * the Next.js server, which proxies login, signup and refresh on behalf of
 * every visitor at once. For the second kind the connection address is the
 * frontend's, so limiting by it would put every visitor in one bucket — the
 * first burst would lock all of them out. The frontend therefore forwards the
 * visitor's address, and proves it is the frontend with a shared secret.
 */

type IncomingRequest = {
  headers: Record<string, string | string[] | undefined>;
  ip?: string;
};

const CLIENT_IP_HEADER = 'x-client-ip';
const INTERNAL_SECRET_HEADER = 'x-internal-secret';

function headerValue(
  headers: IncomingRequest['headers'],
  name: string,
): string | undefined {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Returns the address to limit by, or `null` when it cannot be established.
 * `null` means *do not limit this request* — never fall back to the proxy's
 * own address, which would lump unrelated visitors together.
 */
export function resolveClientIp(
  req: IncomingRequest,
  internalSecret: string | undefined,
): string | null {
  const claimsToBeInternal =
    internalSecret !== undefined &&
    headerValue(req.headers, INTERNAL_SECRET_HEADER) === internalSecret;

  if (!claimsToBeInternal) {
    // A browser talking to the API directly. Express has already applied the
    // trust proxy setting, so req.ip is whatever the deployment says it is.
    // A forwarded header without the secret is ignored: otherwise anyone
    // could pick their own bucket, or somebody else's.
    return req.ip ?? null;
  }

  const forwarded = headerValue(req.headers, CLIENT_IP_HEADER);
  const clientIp = forwarded?.split(',')[0]?.trim();
  return clientIp ? clientIp : null;
}

/**
 * How many proxies sit in front of the app, for Express's `trust proxy`.
 * Zero means the connection address is used as-is. Behind an ingress that is
 * the ingress itself, so in production the value must be set explicitly (an
 * explicit `0` is fine when nothing fronts the API). Outside production blank
 * means 0. A value that is not a whole number stops the app rather than
 * silently attributing every request to the same place.
 */
export function resolveTrustProxyHops(
  raw: string | undefined,
  nodeEnv: string | undefined,
): number {
  if (!raw?.trim()) {
    if (nodeEnv === 'production') {
      throw new Error(
        'TRUST_PROXY_HOPS must be set to the number of proxies in front of the API when NODE_ENV=production',
      );
    }
    return 0;
  }

  const hops = Number(raw);
  if (!Number.isInteger(hops) || hops < 0) {
    throw new Error(
      `TRUST_PROXY_HOPS must be a whole number of proxies, got "${raw}"`,
    );
  }
  return hops;
}
