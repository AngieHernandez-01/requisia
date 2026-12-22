import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  parseForgotPasswordInput,
  parseLoginInput,
  parsePasswordChangeInput,
  parseProfileNameInput,
  parseRegisterInput,
  parseResetPasswordInput,
  passwordWeakness,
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
    parseRegisterInput({ name: '  Angie  ', email: ' ANGIE@Ejemplo.COM ', password: 'cielo-verde-2026' }),
    { name: 'Angie', email: 'angie@ejemplo.com', password: 'cielo-verde-2026' },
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

test('validates profile name and password change inputs', () => {
  assert.deepEqual(parseProfileNameInput({ name: '  Angie H.  ' }), { name: 'Angie H.' });
  assert.throws(() => parseProfileNameInput({ name: 'A' }), /nombre/i);

  assert.deepEqual(
    parsePasswordChangeInput({ currentPassword: 'old', newPassword: 'newpassword123' }, true),
    { currentPassword: 'old', newPassword: 'newpassword123' },
  );
  assert.throws(
    () => parsePasswordChangeInput({ currentPassword: '', newPassword: 'newpassword123' }, true),
    /contraseña actual/i,
  );
  assert.deepEqual(
    parsePasswordChangeInput({ newPassword: 'newpassword123' }, false),
    { currentPassword: '', newPassword: 'newpassword123' },
  );
  assert.throws(
    () => parsePasswordChangeInput({ newPassword: 'short' }, false),
    /8 caracteres/i,
  );
});

test('rejects common and single-character passwords at registration and change', () => {
  assert.equal(passwordWeakness('Password123'), passwordWeakness('password123'));
  assert.ok(passwordWeakness('12345678'));
  assert.ok(passwordWeakness('aaaaaaaa'));
  for (const weak of ['P@ssw0rd', 'Barcelona2026!', '1qaz2wsx', '123123123', '11223344', 'Tequiero!!']) {
    assert.ok(passwordWeakness(weak), `${weak} must be rejected`);
  }
  for (const fine of ['cielo-verde-2026', 'MiPerroToby2019!', '49 gatos negros', '123456789012345']) {
    assert.equal(passwordWeakness(fine), null, `${fine} must be accepted`);
  }
  assert.throws(() => parseRegisterInput({ name: 'Ana', email: 'a@b.co', password: 'password' }), /demasiado común/);
  assert.throws(() => parsePasswordChangeInput({ currentPassword: 'x', newPassword: 'qwerty123' }, true), /demasiado común/);
});

test('validates forgot-password and reset-password inputs', () => {
  assert.deepEqual(parseForgotPasswordInput({ email: ' USER@Example.COM ' }), { email: 'user@example.com' });
  assert.throws(() => parseForgotPasswordInput({ email: 'not-an-email' }), /correo/i);

  const validToken = 'a'.repeat(43);
  assert.deepEqual(
    parseResetPasswordInput({ token: ` ${validToken} `, newPassword: 'cielo-verde-2026' }),
    { token: validToken, newPassword: 'cielo-verde-2026' },
  );
  assert.throws(() => parseResetPasswordInput({ token: 'short', newPassword: 'cielo-verde-2026' }), /enlace/i);
  assert.throws(() => parseResetPasswordInput({ token: validToken, newPassword: 'password123' }), /demasiado común/i);
});
