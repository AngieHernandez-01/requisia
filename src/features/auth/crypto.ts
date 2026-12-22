import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const derived = scryptSync(password, salt, expected.length);
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export interface RegisterInput {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

export interface LoginInput {
  readonly email: string;
  readonly password: string;
}

export function parseRegisterInput(value: unknown): RegisterInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos de registro no válidos');
  }
  const input = value as Record<string, unknown>;
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (name.length < 2 || name.length > 80) {
    throw new Error('El nombre debe tener entre 2 y 80 caracteres');
  }
  if (!email || email.length > 160 || !EMAIL_PATTERN.test(email)) {
    throw new Error('Ingresa un correo electrónico válido');
  }
  const weakness = passwordWeakness(password);
  if (weakness) throw new Error(`La contraseña ${weakness}`);
  return { name, email, password };
}

// shortcut: a local heuristic (common words, their l33t/number variants, repeats, short digit runs), not a breached-password service; switch to a k-anonymity breach check if accounts hold sensitive data.
// Base words: a password is weak when it is one of these once l33t is undone and trailing digits/symbols are removed.
const COMMON_BASES = new Set([
  'password', 'passwd', 'pass', 'contraseña', 'contrasena', 'clave', 'secreto', 'usuario', 'user', 'login', 'admin',
  'administrador', 'test', 'prueba', 'demo', 'requisia', 'welcome', 'bienvenido', 'hola', 'hello', 'letmein', 'iloveyou',
  'teamo', 'tequiero', 'love', 'amor', 'amorcito', 'familia', 'family', 'amigos', 'friends', 'dios', 'jesus', 'cristo',
  'angel', 'qwerty', 'qwertyui', 'qwertyuiop', 'qwer', 'asdf', 'asdfgh', 'asdfghjk', 'asdfghjkl', 'zxcvbnm', 'abc',
  'abcd', 'abcdef', 'abcdefgh', '1q2w3e4r', '1q2w3e4r5t', '1qaz2wsx', 'zaq12wsx', 'q1w2e3r4', 'sunshine', 'princess',
  'princesa', 'football', 'futbol', 'soccer', 'baseball', 'basketball', 'trustno', 'dragon', 'starwars', 'whatever',
  'shadow', 'master', 'freedom', 'batman', 'superman', 'spiderman', 'pokemon', 'minecraft', 'charlie', 'michael',
  'jordan', 'monkey', 'hunter', 'killer', 'ranger', 'buster', 'flower', 'lovely', 'mariposa', 'estrella', 'corazon',
  'chocolate', 'computadora', 'computer', 'internet', 'america', 'colombia', 'mexico', 'argentina', 'españa', 'espana',
  'peru', 'chile', 'venezuela', 'barcelona', 'realmadrid', 'madrid', 'perro', 'gato', 'tigre', 'samsung', 'iphone',
  'google', 'facebook', 'instagram', 'linkedin',
]);

const LEET: Record<string, string> = { '@': 'a', '4': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '$': 's', '5': 's', '7': 't' };

/** Returns why a new password is too weak, or null when it is acceptable. */
export function passwordWeakness(password: string): string | null {
  if (password.length < 8 || password.length > 128) return 'debe tener entre 8 y 128 caracteres';
  const lower = password.toLowerCase();
  const base = lower.replace(/[\d\W_]+$/u, '');
  const unleet = (value: string) => value.replace(/[@4310!$57]/g, (ch) => LEET[ch] ?? ch).replace(/[\d\W_]+$/u, '');
  const isCommon = [lower, base, unleet(lower), unleet(base)].some((candidate) => COMMON_BASES.has(candidate));
  const repeatsOneChunk = /^(.{1,4})\1+$/u.test(password); // aaaaaaaa, 12341234, 123123123
  const shortDigitsOnly = /^\d{8,11}$/.test(password); // dates, phone numbers, 12345678
  return isCommon || repeatsOneChunk || shortDigitsOnly ? 'es demasiado común; elige otra más difícil de adivinar' : null;
}

export function parseLoginInput(value: unknown): LoginInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos de inicio de sesión no válidos');
  }
  const input = value as Record<string, unknown>;
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!email || !EMAIL_PATTERN.test(email)) {
    throw new Error('Ingresa un correo electrónico válido');
  }
  if (!password || password.length > 128) {
    throw new Error('Ingresa tu contraseña');
  }
  return { email, password };
}

export interface ProfileNameInput {
  readonly name: string;
}

export function parseProfileNameInput(value: unknown): ProfileNameInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos del perfil no válidos');
  }
  const input = value as Record<string, unknown>;
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length < 2 || name.length > 80) {
    throw new Error('El nombre debe tener entre 2 y 80 caracteres');
  }
  return { name };
}

export interface PasswordChangeInput {
  readonly currentPassword: string;
  readonly newPassword: string;
}

export function parsePasswordChangeInput(
  value: unknown,
  requireCurrentPassword: boolean,
): PasswordChangeInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos de contraseña no válidos');
  }
  const input = value as Record<string, unknown>;
  const currentPassword = typeof input.currentPassword === 'string' ? input.currentPassword : '';
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';

  if (requireCurrentPassword && !currentPassword) {
    throw new Error('Ingresa tu contraseña actual');
  }
  const weakness = passwordWeakness(newPassword);
  if (weakness) throw new Error(`La nueva contraseña ${weakness}`);
  return { currentPassword, newPassword };
}

export interface ForgotPasswordInput {
  readonly email: string;
}

export function parseForgotPasswordInput(value: unknown): ForgotPasswordInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos de recuperación no válidos');
  }
  const input = value as Record<string, unknown>;
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (!email || email.length > 160 || !EMAIL_PATTERN.test(email)) {
    throw new Error('Ingresa un correo electrónico válido');
  }
  return { email };
}

export interface ResetPasswordInput {
  readonly token: string;
  readonly newPassword: string;
}

export function parseResetPasswordInput(value: unknown): ResetPasswordInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos de restablecimiento no válidos');
  }
  const input = value as Record<string, unknown>;
  const token = typeof input.token === 'string' ? input.token.trim() : '';
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  if (!token || token.length < 20 || token.length > 200) {
    throw new Error('El enlace de recuperación no es válido o ha expirado');
  }
  const weakness = passwordWeakness(newPassword);
  if (weakness) throw new Error(`La nueva contraseña ${weakness}`);
  return { token, newPassword };
}
