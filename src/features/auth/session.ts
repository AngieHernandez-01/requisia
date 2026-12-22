import { and, eq, gt, isNull } from 'drizzle-orm';
import { cookies } from 'next/headers.js';
import type { NextResponse } from 'next/server.js';
import { getDatabase } from '../discovery/database.ts';
import { passwordResetTokens, sessions, users } from '../discovery/schema.ts';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
  type LoginInput,
  type PasswordChangeInput,
  type RegisterInput,
} from './crypto.ts';

export const SESSION_COOKIE_NAME = 'requisia_session';
export const GOOGLE_STATE_COOKIE_NAME = 'requisia_oauth_state';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

export interface AuthUserProfile extends AuthUser {
  readonly hasPassword: boolean;
  readonly hasGoogle: boolean;
  readonly createdAt: string;
}

export function isAuthRequired(): boolean {
  return process.env.REQUIRE_AUTH === 'true';
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function getAppBaseUrl(requestUrl?: string): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (requestUrl) {
    const parsed = new URL(requestUrl);
    return `${parsed.protocol}//${parsed.host}`;
  }
  return 'http://127.0.0.1:3000';
}

export async function createSessionForUser(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await getDatabase().insert(sessions).values({ tokenHash, userId, expiresAt });
  return { token, expiresAt };
}

export function setSessionCookie(response: NextResponse, token: string, expiresAt: Date) {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    const tokenHash = hashSessionToken(token);
    const [row] = await getDatabase()
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        avatarUrl: users.avatarUrl,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())))
      .limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

export async function resolveActor(): Promise<
  | { readonly status: 'ok'; readonly userId: string | null; readonly user: AuthUser | null }
  | { readonly status: 'unauthorized' }
> {
  const user = await getCurrentUser();
  if (!user && isAuthRequired()) {
    return { status: 'unauthorized' };
  }
  return { status: 'ok', userId: user?.id ?? null, user };
}

export async function deleteCurrentSession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return;
    await getDatabase().delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
  } catch {
    // Best-effort cleanup on logout
  }
}

export async function registerUser(input: RegisterInput): Promise<
  | { result: 'created'; user: AuthUser; session: { token: string; expiresAt: Date } }
  | { result: 'email_exists' }
> {
  const db = getDatabase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
  if (existing) return { result: 'email_exists' };

  const passwordHash = hashPassword(input.password);
  const [created] = await db.insert(users).values({
    email: input.email,
    name: input.name,
    passwordHash,
  }).returning({
    id: users.id,
    email: users.email,
    name: users.name,
    avatarUrl: users.avatarUrl,
  });

  const session = await createSessionForUser(created!.id);
  return { result: 'created', user: created!, session };
}

export async function authenticateUser(input: LoginInput): Promise<
  | { result: 'authenticated'; user: AuthUser; session: { token: string; expiresAt: Date } }
  | { result: 'invalid_credentials' }
> {
  const [row] = await getDatabase()
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (!row?.passwordHash || !verifyPassword(input.password, row.passwordHash)) {
    return { result: 'invalid_credentials' };
  }

  const session = await createSessionForUser(row.id);
  return {
    result: 'authenticated',
    user: { id: row.id, email: row.email, name: row.name, avatarUrl: row.avatarUrl },
    session,
  };
}

export async function upsertGoogleUser(profile: {
  readonly googleId: string;
  readonly email: string;
  readonly name: string;
  readonly avatarUrl?: string | null;
}): Promise<{ user: AuthUser; session: { token: string; expiresAt: Date } }> {
  const db = getDatabase();
  const email = profile.email.trim().toLowerCase();
  const name = profile.name.trim().slice(0, 80) || email.split('@')[0] || 'Usuario';

  const [byGoogle] = await db
    .select({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.googleId, profile.googleId))
    .limit(1);

  let user = byGoogle;
  if (!user) {
    const [byEmail] = await db
      .select({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (byEmail) {
      const [linked] = await db
        .update(users)
        .set({
          googleId: profile.googleId,
          avatarUrl: profile.avatarUrl ?? byEmail.avatarUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.id, byEmail.id))
        .returning({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl });
      user = linked!;
    } else {
      const [created] = await db
        .insert(users)
        .values({
          email,
          name,
          googleId: profile.googleId,
          avatarUrl: profile.avatarUrl ?? null,
        })
        .returning({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl });
      user = created!;
    }
  }

  const session = await createSessionForUser(user.id);
  return { user, session };
}

export async function getCurrentUserProfile(): Promise<AuthUserProfile | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const db = getDatabase();
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
      passwordHash: users.passwordHash,
      googleId: users.googleId,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatarUrl,
    hasPassword: Boolean(row.passwordHash),
    hasGoogle: Boolean(row.googleId),
    createdAt: row.createdAt.toISOString(),
  };
}

export async function updateUserName(userId: string, name: string): Promise<AuthUser | null> {
  const db = getDatabase();
  const [updated] = await db
    .update(users)
    .set({ name: name.trim(), updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
    });
  return updated ?? null;
}

export async function updateUserPassword(
  userId: string,
  input: PasswordChangeInput,
): Promise<{ result: 'updated' } | { result: 'invalid_current_password' } | { result: 'not_found' }> {
  const db = getDatabase();
  const [row] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!row) return { result: 'not_found' };
  if (row.passwordHash && !verifyPassword(input.currentPassword, row.passwordHash)) {
    return { result: 'invalid_current_password' };
  }

  await db
    .update(users)
    .set({ passwordHash: hashPassword(input.newPassword), updatedAt: new Date() })
    .where(eq(users.id, userId));

  return { result: 'updated' };
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  const db = getDatabase();
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes

export async function createPasswordResetToken(
  email: string,
): Promise<{ user: { id: string; email: string; name: string }; token: string } | null> {
  const db = getDatabase();
  const normalized = email.trim().toLowerCase();
  const [user] = await db
    .select({ id: users.id, email: users.email, name: users.name })
    .from(users)
    .where(eq(users.email, normalized))
    .limit(1);

  if (!user) return null;

  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);

  await db.transaction(async (tx) => {
    await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id));
    await tx.insert(passwordResetTokens).values({
      tokenHash,
      userId: user.id,
      expiresAt,
    });
  });

  return { user, token };
}

export async function consumePasswordResetToken(
  token: string,
  newPassword: string,
): Promise<{ result: 'updated' } | { result: 'invalid_or_expired' }> {
  const db = getDatabase();
  const tokenHash = hashSessionToken(token);

  return db.transaction(async (tx) => {
    const [consumed] = await tx
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, new Date()),
        ),
      )
      .returning({ userId: passwordResetTokens.userId });

    if (!consumed) return { result: 'invalid_or_expired' };

    await tx
      .update(users)
      .set({ passwordHash: hashPassword(newPassword), updatedAt: new Date() })
      .where(eq(users.id, consumed.userId));

    // Invalidate all existing sessions after password reset
    await tx.delete(sessions).where(eq(sessions.userId, consumed.userId));

    return { result: 'updated' };
  });
}
