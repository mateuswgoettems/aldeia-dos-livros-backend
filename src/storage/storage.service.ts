import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { assertStorageUrlsSecure } from '../common/config/storage-urls';

@Injectable()
export class StorageService {
  private readonly client: S3Client;
  private readonly presignClient: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(private readonly config: ConfigService) {
    this.bucket = config.getOrThrow<string>('S3_BUCKET');
    this.publicUrl = config
      .getOrThrow<string>('S3_PUBLIC_URL')
      .replace(/\/$/, '');

    const endpoint = config.get<string>('S3_ENDPOINT');
    const presignEndpoint = config.get<string>('S3_PRESIGN_ENDPOINT');
    assertStorageUrlsSecure({
      publicUrl: this.publicUrl,
      presignEndpoint: presignEndpoint ?? endpoint,
      nodeEnv: config.get<string>('NODE_ENV'),
    });

    const options = {
      region: config.getOrThrow<string>('S3_REGION'),
      credentials: {
        accessKeyId: config.getOrThrow<string>('S3_ACCESS_KEY'),
        secretAccessKey: config.getOrThrow<string>('S3_SECRET_KEY'),
      },
      forcePathStyle: true,
      // By default SDK v3 signs a CRC32 of the (still empty) body into
      // presigned URLs, and the store then rejects the real upload with
      // BadDigest. Checksums only where an operation requires one.
      requestChecksumCalculation: 'WHEN_REQUIRED' as const,
      responseChecksumValidation: 'WHEN_REQUIRED' as const,
    };
    this.client = new S3Client({ ...options, endpoint });
    // Presigning is offline: this client only supplies the public host to sign.
    this.presignClient = new S3Client({
      ...options,
      endpoint: presignEndpoint ?? endpoint,
    });
  }

  async generatePresignedPutUrl(
    key: string,
    contentType: string,
    expiresIn = 300,
  ): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
    });
    return getSignedUrl(this.presignClient, command, { expiresIn });
  }

  /**
   * Size in bytes of what was uploaded to that key, or null when nothing was.
   * The presigned URL is handed out before the file exists, so this tells a
   * confirmed upload from an abandoned one, and lets the caller cap its size.
   */
  async getObjectSize(key: string): Promise<number | null> {
    try {
      const head = await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return head.ContentLength ?? 0;
    } catch {
      return null;
    }
  }

  /**
   * Uploads straight from the server, for the times there is no browser to
   * hand a presigned URL to — seeding a demo catalog, for one.
   */
  async putObject(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  extractKeyFromUrl(url: string): string {
    const parsed = new URL(url);
    const base = new URL(this.publicUrl);
    // Strip the base path prefix (e.g. /bucket-name) leaving only the object key.
    return parsed.pathname.slice(base.pathname.replace(/\/?$/, '/').length);
  }

  buildPublicUrl(key: string): string {
    return `${this.publicUrl}/${key}`;
  }
}
