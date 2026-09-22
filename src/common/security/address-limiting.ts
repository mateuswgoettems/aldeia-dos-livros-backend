/**
 * Limiting by address needs INTERNAL_PROXY_SECRET: without it the frontend
 * cannot say which visitor it is calling for, and the guard skips every
 * request rather than count a whole site as one caller.
 *
 * Skipping silently would leave a control that is off while looking on, so
 * production refuses to start without the secret — the same stance
 * CORS_ORIGINS takes. Elsewhere it is a warning, because local work and
 * tests should not need it.
 */
export function assertAddressLimitingConfigured({
  secret,
  nodeEnv,
  warn,
}: {
  secret: string | undefined;
  nodeEnv: string | undefined;
  warn: (message: string) => void;
}): void {
  if (secret?.trim()) return;

  const explanation =
    'auth mutations are not limited by address: INTERNAL_PROXY_SECRET is not set, ' +
    'so the frontend cannot forward each visitor and every call it proxies looks like one caller';

  if (nodeEnv === 'production') {
    throw new Error(
      `Refusing to start — ${explanation}. Set INTERNAL_PROXY_SECRET here and on the frontend.`,
    );
  }

  warn(`Requests are not limited by address — ${explanation}.`);
}
