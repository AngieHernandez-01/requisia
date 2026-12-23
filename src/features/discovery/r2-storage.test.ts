import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAttachmentStorageKey, signR2Request } from './r2-storage.ts';

test('buildAttachmentStorageKey creates safe project-scoped keys', () => {
  const key = buildAttachmentStorageKey('proj-123', 'Escudo Final (v2)!!.png');
  assert.match(key, /^projects\/proj-123\/[0-9a-f-]+-escudo-final-v2-.png$/);
});

test('signR2Request produces valid AWS4-HMAC-SHA256 headers and R2 endpoint URL', () => {
  const signed = signR2Request({
    config: {
      accountId: 'abc123account',
      accessKeyId: 'AKIA_TEST_KEY',
      secretAccessKey: 'SECRET_TEST_VALUE',
      bucket: 'requisia-files',
    },
    method: 'PUT',
    key: 'projects/p1/render.png',
    payload: Buffer.from('hello-r2'),
    contentType: 'image/png',
    now: new Date('2026-12-22T19:00:00.000Z'),
  });

  assert.equal(signed.url, 'https://abc123account.r2.cloudflarestorage.com/requisia-files/projects/p1/render.png');
  assert.equal(signed.headers['x-amz-date'], '20261222T190000Z');
  assert.equal(signed.headers['content-type'], 'image/png');
  assert.match(
    signed.headers.authorization,
    /^AWS4-HMAC-SHA256 Credential=AKIA_TEST_KEY\/20261222\/auto\/s3\/aws4_request, SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date, Signature=[0-9a-f]{64}$/,
  );
});
