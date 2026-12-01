import { resolveClientIp, resolveTrustProxyHops } from './client-ip';

const SECRET = 'shared-with-the-frontend';

function request(
  headers: Record<string, string | undefined>,
  ip = '10.0.0.7',
): Parameters<typeof resolveClientIp>[0] {
  return { headers, ip };
}

describe('resolveClientIp', () => {
  it('takes the address the trusted caller forwarded', () => {
    const result = resolveClientIp(
      request({
        'x-internal-secret': SECRET,
        'x-client-ip': '203.0.113.9',
      }),
      SECRET,
    );

    expect(result).toBe('203.0.113.9');
  });

  it('uses the connection address when no internal caller is involved', () => {
    // A request straight at the API: Express has already applied trust proxy,
    // so req.ip is what the deployment says the caller is.
    expect(resolveClientIp(request({}, '198.51.100.4'), SECRET)).toBe(
      '198.51.100.4',
    );
  });

  it('ignores a forwarded address that carries no secret', () => {
    // Otherwise anyone could pick their own bucket, or someone else's.
    const result = resolveClientIp(
      request({ 'x-client-ip': '203.0.113.9' }, '198.51.100.4'),
      SECRET,
    );

    expect(result).toBe('198.51.100.4');
  });

  it('ignores a forwarded address whose secret is wrong', () => {
    const result = resolveClientIp(
      request(
        { 'x-internal-secret': 'guessed', 'x-client-ip': '203.0.113.9' },
        '198.51.100.4',
      ),
      SECRET,
    );

    expect(result).toBe('198.51.100.4');
  });

  it('gives up rather than blame the proxy when the trusted caller sent no address', () => {
    // The frontend server proxies login for every visitor. Falling back to
    // req.ip here would put all of them in one bucket, which is worse than
    // not limiting: the first burst would lock everyone out.
    const result = resolveClientIp(
      request({ 'x-internal-secret': SECRET }, '10.0.0.7'),
      SECRET,
    );

    expect(result).toBeNull();
  });

  it('gives up when no secret is configured but a caller claims to be internal', () => {
    const result = resolveClientIp(
      request({ 'x-internal-secret': 'anything' }, '10.0.0.7'),
      undefined,
    );

    expect(result).toBe('10.0.0.7');
  });

  it('takes the first entry when a header arrives repeated', () => {
    const result = resolveClientIp(
      request({
        'x-internal-secret': SECRET,
        'x-client-ip': '203.0.113.9, 198.51.100.4',
      }),
      SECRET,
    );

    expect(result).toBe('203.0.113.9');
  });

  it('gives up on a blank forwarded address instead of using the empty string', () => {
    const result = resolveClientIp(
      request(
        { 'x-internal-secret': SECRET, 'x-client-ip': '   ' },
        '10.0.0.7',
      ),
      SECRET,
    );

    expect(result).toBeNull();
  });
});

describe('resolveTrustProxyHops', () => {
  it('trusts nothing by default outside production', () => {
    expect(resolveTrustProxyHops(undefined, undefined)).toBe(0);
    expect(resolveTrustProxyHops('', 'development')).toBe(0);
  });

  it.each([undefined, '', '  '])(
    'requires an explicit value in production, got %p',
    (value) => {
      expect(() => resolveTrustProxyHops(value, 'production')).toThrow(
        /TRUST_PROXY_HOPS/,
      );
    },
  );

  it('accepts an explicit value in production, including 0', () => {
    expect(resolveTrustProxyHops('0', 'production')).toBe(0);
    expect(resolveTrustProxyHops('1', 'production')).toBe(1);
  });

  it('reads the configured number of hops', () => {
    expect(resolveTrustProxyHops('1', undefined)).toBe(1);
    expect(resolveTrustProxyHops('2', undefined)).toBe(2);
  });

  it.each(['one', '-1', '1.5'])(
    'refuses to start on %p rather than guess',
    (value) => {
      expect(() => resolveTrustProxyHops(value, 'development')).toThrow(
        /TRUST_PROXY_HOPS/,
      );
      expect(() => resolveTrustProxyHops(value, 'production')).toThrow(
        /TRUST_PROXY_HOPS/,
      );
    },
  );
});
