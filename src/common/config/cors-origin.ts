type OriginCallback = (err: Error | null, allow?: boolean) => void;
type OriginMatcher = (origin: string | undefined, cb: OriginCallback) => void;

/**
 * Entries are exact origins (`https://aldeia.dev`), optionally with a single
 * leading `*.` wildcard for one level of subdomain (`https://*.vercel.app`),
 * which is what preview deployments need.
 */
function toPattern(entry: string): RegExp {
  const escaped = entry.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped.replace('\\*\\.', '[^.]+\\.')}$`);
}

/**
 * Builds the `origin` option for `app.enableCors()` from a comma-separated
 * list. Outside production an empty list still reflects any origin, which
 * keeps local work and tests simple; in production it is a boot error,
 * because an API that answers every origin is the thing this replaces.
 */
export function resolveCorsOrigin(
  raw: string | undefined,
  nodeEnv: string | undefined,
): true | OriginMatcher {
  const entries = (raw ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (entries.length === 0) {
    if (nodeEnv === 'production') {
      throw new Error(
        'CORS_ORIGINS must list the allowed origins when NODE_ENV=production',
      );
    }
    return true;
  }

  const patterns = entries.map(toPattern);

  return (origin, cb) => {
    // No Origin header: curl, server-to-server and same-origin requests. There
    // is no browser to protect, and refusing them would break the API.
    if (!origin) return cb(null, true);
    cb(
      null,
      patterns.some((pattern) => pattern.test(origin)),
    );
  };
}
