/**
 * In production the public URL ends up in `coverUrl` (mixed content on https
 * pages) and the presign endpoint is called by the browser, so both must be
 * https. Unset presign endpoint with unset S3_ENDPOINT means AWS: already https.
 */
export function assertStorageUrlsSecure({
  publicUrl,
  presignEndpoint,
  nodeEnv,
}: {
  publicUrl: string;
  presignEndpoint?: string;
  nodeEnv?: string;
}): void {
  if (nodeEnv !== 'production') return;

  if (!isHttps(publicUrl)) {
    throw new Error(
      'S3_PUBLIC_URL must be an https URL when NODE_ENV=production',
    );
  }
  if (presignEndpoint && !isHttps(presignEndpoint)) {
    throw new Error(
      'S3_PRESIGN_ENDPOINT (or S3_ENDPOINT when unset) must be an https URL when NODE_ENV=production',
    );
  }
}

function isHttps(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}
