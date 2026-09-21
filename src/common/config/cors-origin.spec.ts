import { resolveCorsOrigin } from './cors-origin';

/** express-cors hands the callback style an origin and expects allow/deny. */
function isAllowed(
  origin: string | undefined,
  raw: string | undefined,
  nodeEnv = 'production',
): boolean {
  const resolved = resolveCorsOrigin(raw, nodeEnv);
  if (typeof resolved === 'boolean') return resolved;

  let allowed: boolean | undefined;
  resolved(origin, (_err, decision) => {
    allowed = decision;
  });
  return allowed === true;
}

describe('resolveCorsOrigin', () => {
  it('allows an origin on the list', () => {
    expect(
      isAllowed(
        'https://aldeia.dev',
        'https://aldeia.dev,https://admin.aldeia.dev',
      ),
    ).toBe(true);
  });

  it('turns away an origin that is not on the list', () => {
    expect(isAllowed('https://evil.example', 'https://aldeia.dev')).toBe(false);
  });

  it('matches a subdomain wildcard, and only one level of it', () => {
    const list = 'https://*.vercel.app';

    expect(isAllowed('https://aldeia-abc123.vercel.app', list)).toBe(true);
    expect(isAllowed('https://a.b.vercel.app', list)).toBe(false);
    // The dot is a literal, not "any character".
    expect(isAllowed('https://aldeia-abcxvercel.app', list)).toBe(false);
  });

  it('does not let a listed origin match as a prefix or suffix', () => {
    expect(
      isAllowed('https://aldeia.dev.evil.example', 'https://aldeia.dev'),
    ).toBe(false);
    expect(isAllowed('https://notaldeia.dev', 'https://aldeia.dev')).toBe(
      false,
    );
  });

  it('allows requests that carry no Origin at all', () => {
    // curl, server-to-server and same-origin calls: there is nothing for the
    // browser to protect here, and turning them away would break the API.
    expect(isAllowed(undefined, 'https://aldeia.dev')).toBe(true);
  });

  it('ignores blank entries and surrounding spaces', () => {
    expect(isAllowed('https://aldeia.dev', ' https://aldeia.dev , ,')).toBe(
      true,
    );
  });

  it('reflects any origin outside production when the list is empty', () => {
    expect(resolveCorsOrigin(undefined, 'development')).toBe(true);
    expect(resolveCorsOrigin('  ', 'test')).toBe(true);
  });

  it('refuses to boot in production without a list', () => {
    expect(() => resolveCorsOrigin(undefined, 'production')).toThrow(
      /CORS_ORIGINS/,
    );
  });
});
