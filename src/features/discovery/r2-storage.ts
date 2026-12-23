import { createHash, createHmac, randomUUID } from 'node:crypto';

export interface R2Config {
  readonly accountId: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly bucket: string;
}

export function readR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucket };
}

export function isR2Configured(): boolean {
  return readR2Config() !== null;
}

export function buildAttachmentStorageKey(projectId: string, fileName: string): string {
  const safeName = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'file';
  return `projects/${projectId}/${randomUUID()}-${safeName}`;
}

function sha256Hex(data: string | Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: string | Buffer, data: string): Buffer {
  return createHmac('sha256', key).update(data).digest();
}

function encodeR2Path(key: string): string {
  return key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function signR2Request(input: {
  readonly config: R2Config;
  readonly method: 'GET' | 'PUT' | 'DELETE';
  readonly key: string;
  readonly payload: Uint8Array;
  readonly contentType?: string;
  readonly now?: Date;
}): { readonly url: string; readonly headers: Record<string, string> } {
  const now = input.now ?? new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const region = 'auto';
  const service = 's3';
  const host = `${input.config.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeURIComponent(input.config.bucket)}/${encodeR2Path(input.key)}`;
  const payloadHash = sha256Hex(input.payload);

  const canonicalHeadersList: [string, string][] = [
    ...(input.contentType ? ([['content-type', input.contentType]] as [string, string][]) : []),
    ['host', host],
    ['x-amz-content-sha256', payloadHash],
    ['x-amz-date', amzDate],
  ];
  canonicalHeadersList.sort(([a], [b]) => a.localeCompare(b));

  const canonicalHeaders = `${canonicalHeadersList.map(([k, v]) => `${k}:${v}`).join('\n')}\n`;
  const signedHeaders = canonicalHeadersList.map(([k]) => k).join(';');
  const canonicalRequest = [
    input.method,
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${input.config.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${input.config.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers: Record<string, string> = {
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    authorization,
    ...(input.contentType ? { 'content-type': input.contentType } : {}),
  };

  return {
    url: `https://${host}${canonicalUri}`,
    headers,
  };
}

export async function uploadObjectToR2(
  key: string,
  buffer: Buffer,
  contentType: string,
): Promise<void> {
  const config = readR2Config();
  if (!config) throw new Error('Cloudflare R2 is not configured');
  const signed = signR2Request({
    config,
    method: 'PUT',
    key,
    payload: buffer,
    contentType,
  });
  const response = await fetch(signed.url, {
    method: 'PUT',
    headers: signed.headers,
    body: new Uint8Array(buffer),
  });
  if (!response.ok) {
    throw new Error(`R2 upload failed with HTTP ${response.status}`);
  }
}

export async function downloadObjectFromR2(key: string): Promise<Buffer | null> {
  const config = readR2Config();
  if (!config) throw new Error('Cloudflare R2 is not configured');
  const signed = signR2Request({
    config,
    method: 'GET',
    key,
    payload: new Uint8Array(0),
  });
  const response = await fetch(signed.url, {
    method: 'GET',
    headers: signed.headers,
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`R2 download failed with HTTP ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

export async function deleteObjectFromR2(key: string): Promise<void> {
  const config = readR2Config();
  if (!config) return;
  try {
    const signed = signR2Request({
      config,
      method: 'DELETE',
      key,
      payload: new Uint8Array(0),
    });
    await fetch(signed.url, {
      method: 'DELETE',
      headers: signed.headers,
    });
  } catch {
    // Best-effort cleanup; never block DB deletion if R2 is momentarily unreachable
  }
}
