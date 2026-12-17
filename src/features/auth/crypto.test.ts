import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  parseLoginInput,
  parseRegisterInput,
  verifyPassword,
} from './crypto.ts';

test('hashes and verifies passwords with scrypt and timing-safe comparison', () => {
  const hash = hashPassword('ClaveSegura2026!');
  assert.match(hash, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(verifyPassword('ClaveSegura2026!', hash), true);
  assert.equal(verifyPassword('ClaveIncorrecta', hash), false);
  assert.equal(verifyPassword('ClaveSegura2026!', 'invalid-hash'), false);
});

test('generates unique session tokens and hashes them deterministically', () => {
  const t1 = generateSessionToken();
  const t2 = generateSessionToken();
  assert.notEqual(t1, t2);
  assert.equal(hashSessionToken(t1), hashSessionToken(t1));
  assert.equal(hashSessionToken(t1).length, 64);
});

test('validates register and login inputs cleanly', () => {
  assert.deepEqual(
    parseRegisterInput({ name: '  Angie  ', email: ' ANGIE@Ejemplo.COM ', password: 'password123' }),
    { name: 'Angie', email: 'angie@ejemplo.com', password: 'password123' },
  );
  assert.throws(() => parseRegisterInput({ name: 'A', email: 'a@b.com', password: 'password123' }), /nombre/i);
  assert.throws(() => parseRegisterInput({ name: 'Angie', email: 'bad-email', password: 'password123' }), /correo/i);
  assert.throws(() => parseRegisterInput({ name: 'Angie', email: 'a@b.com', password: 'short' }), /8 caracteres/i);

  assert.deepEqual(
    parseLoginInput({ email: ' USER@Test.co ', password: 'secret' }),
    { email: 'user@test.co', password: 'secret' },
  );
  assert.throws(() => parseLoginInput({ email: 'bad', password: 'secret' }), /correo/i);
  assert.throws(() => parseLoginInput({ email: 'a@b.com', password: '' }), /contraseña/i);
});
