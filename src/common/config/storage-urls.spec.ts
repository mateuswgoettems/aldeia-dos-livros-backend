import { assertStorageUrlsSecure } from './storage-urls';

describe('assertStorageUrlsSecure', () => {
  it('rejects an http public URL in production', () => {
    expect(() =>
      assertStorageUrlsSecure({
        publicUrl: 'http://cdn.example.com/b',
        nodeEnv: 'production',
      }),
    ).toThrow('S3_PUBLIC_URL');
  });

  it('rejects an http presign endpoint in production', () => {
    expect(() =>
      assertStorageUrlsSecure({
        publicUrl: 'https://cdn.example.com/b',
        presignEndpoint: 'http://minio.internal:9000',
        nodeEnv: 'production',
      }),
    ).toThrow('S3_PRESIGN_ENDPOINT');
  });

  it('accepts https everywhere in production, or no endpoint (AWS)', () => {
    expect(() =>
      assertStorageUrlsSecure({
        publicUrl: 'https://cdn.example.com/b',
        presignEndpoint: 'https://storage.example.com',
        nodeEnv: 'production',
      }),
    ).not.toThrow();
    expect(() =>
      assertStorageUrlsSecure({
        publicUrl: 'https://cdn.example.com/b',
        nodeEnv: 'production',
      }),
    ).not.toThrow();
  });

  it('does nothing outside production', () => {
    expect(() =>
      assertStorageUrlsSecure({
        publicUrl: 'http://localhost:9000/b',
        presignEndpoint: 'http://localhost:9000',
        nodeEnv: 'development',
      }),
    ).not.toThrow();
  });
});
