import { assertAddressLimitingConfigured } from './address-limiting';

function check(secret: string | undefined, nodeEnv: string) {
  const warnings: string[] = [];
  assertAddressLimitingConfigured({
    secret,
    nodeEnv,
    warn: (message) => warnings.push(message),
  });
  return warnings;
}

describe('assertAddressLimitingConfigured', () => {
  it('says nothing when the secret is there', () => {
    expect(check('shared-with-the-frontend', 'production')).toEqual([]);
  });

  it('refuses to start in production without it', () => {
    // Otherwise the guard skips every request and nothing says so: a control
    // that is off while looking on.
    expect(() => check(undefined, 'production')).toThrow(
      /INTERNAL_PROXY_SECRET/,
    );
    expect(() => check('   ', 'production')).toThrow(/INTERNAL_PROXY_SECRET/);
  });

  it('warns instead of stopping outside production', () => {
    const warnings = check(undefined, 'development');

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/not limited by address/i);
    expect(warnings[0]).toMatch(/INTERNAL_PROXY_SECRET/);
  });
});
