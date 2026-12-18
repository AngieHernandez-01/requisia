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
  if (password.length < 8 || password.length > 128) {
    throw new Error('La contraseña debe tener al menos 8 caracteres');
  }
  return { name, email, password };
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
  if (newPassword.length < 8 || newPassword.length > 128) {
    throw new Error('La nueva contraseña debe tener al menos 8 caracteres');
  }
  return { currentPassword, newPassword };
}
