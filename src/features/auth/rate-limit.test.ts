import assert from 'node:assert/strict';
import test from 'node:test';
import { clientIp } from './rate-limit.ts';

test('clientIp prefers cf-connecting-ip when present', () => {
  const req = new Request('https://requisia.test/api/auth/login', {
    headers: {
      'cf-connecting-ip': '198.51.100.7',
      'x-forwarded-for': '203.0.113.1, 198.51.100.7',
    },
  });
  assert.equal(clientIp(req), '198.51.100.7');
});

test('clientIp uses rightmost proxy-appended x-forwarded-for hop to prevent client spoofing', () => {
  const req = new Request('https://requisia.test/api/auth/login', {
    headers: {
      'x-forwarded-for': '1.2.3.4, 5.6.7.8, 198.51.100.42',
    },
  });
  assert.equal(clientIp(req), '198.51.100.42');
});

test('clientIp falls back to x-real-ip and then unknown', () => {
  const withRealIp = new Request('https://requisia.test/api/auth/login', {
    headers: { 'x-real-ip': '198.51.100.99' },
  });
  assert.equal(clientIp(withRealIp), '198.51.100.99');

  const withoutHeaders = new Request('https://requisia.test/api/auth/login');
  assert.equal(clientIp(withoutHeaders), 'unknown');
});
