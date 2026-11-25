import { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service';

function build(extra: Record<string, string> = {}) {
  const values: Record<string, string> = {
    S3_BUCKET: 'bucket',
    S3_REGION: 'us-east-1',
    S3_ACCESS_KEY: 'ak',
    S3_SECRET_KEY: 'sk',
    S3_PUBLIC_URL: 'http://minio.internal:9000/bucket',
    S3_ENDPOINT: 'http://minio.internal:9000',
    ...extra,
  };
  const config = {
    get: (k: string) => values[k],
    getOrThrow: (k: string) => values[k],
  } as unknown as ConfigService;
  return new StorageService(config);
}

describe('StorageService.generatePresignedPutUrl', () => {
  it('signs against S3_PRESIGN_ENDPOINT when set', async () => {
    const url = await build({
      S3_PRESIGN_ENDPOINT: 'https://storage.example.com',
    }).generatePresignedPutUrl('covers/x.jpg', 'image/jpeg');
    expect(new URL(url).origin).toBe('https://storage.example.com');
  });

  it('falls back to S3_ENDPOINT', async () => {
    const url = await build().generatePresignedPutUrl(
      'covers/x.jpg',
      'image/jpeg',
    );
    expect(new URL(url).origin).toBe('http://minio.internal:9000');
  });

  it('fails to boot in production with an http public URL', () => {
    expect(() => build({ NODE_ENV: 'production' })).toThrow('S3_PUBLIC_URL');
  });
});
