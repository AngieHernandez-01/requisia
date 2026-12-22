import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server.js';
import { getDatabase } from '../discovery/database.ts';

export interface RateLimitRule {
  readonly limit: number;
  readonly windowMs: number;
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

export const RATE_LIMITS = {
  // Login limits count failed attempts only, so many people behind one shared IP (a classroom) can still sign in.
  // Keyed by email + IP so a stranger elsewhere cannot lock someone out with 10 bad guesses;
  // the per-email backstop still caps guessing spread across many IPs.
  loginFailuresPerEmailIp: { limit: 10, windowMs: FIFTEEN_MINUTES },
  loginFailuresPerEmail: { limit: 50, windowMs: FIFTEEN_MINUTES },
  loginFailuresPerIp: { limit: 100, windowMs: FIFTEEN_MINUTES },
  registerPerIp: { limit: 5, windowMs: ONE_HOUR },
  passwordChangePerUser: { limit: 5, windowMs: FIFTEEN_MINUTES },
  passwordResetPerEmail: { limit: 3, windowMs: FIFTEEN_MINUTES },
  passwordResetPerIp: { limit: 10, windowMs: ONE_HOUR },
} as const satisfies Record<string, RateLimitRule>;

/**
 * Counts one attempt for `key` in a fixed window and reports whether it is still allowed.
 * A single atomic UPSERT, so it holds across several app instances sharing the database.
 */
export async function consumeRateLimit(key: string, rule: RateLimitRule): Promise<boolean> {
  const windowSeconds = Math.ceil(rule.windowMs / 1000);
  const result = await getDatabase().execute<{ attempts: number }>(sql`
    INSERT INTO auth_rate_limits (key, attempts, window_started_at)
    VALUES (${key}, 1, now())
    ON CONFLICT (key) DO UPDATE SET
      attempts = CASE
        WHEN auth_rate_limits.window_started_at <= now() - make_interval(secs => ${windowSeconds}) THEN 1
        ELSE auth_rate_limits.attempts + 1
      END,
      window_started_at = CASE
        WHEN auth_rate_limits.window_started_at <= now() - make_interval(secs => ${windowSeconds}) THEN now()
        ELSE auth_rate_limits.window_started_at
      END
    RETURNING attempts
  `);
  const attempts = Number(result.rows[0]?.attempts ?? 0);
  if (Math.random() < 0.01) {
    // Opportunistic cleanup so the table does not grow without bound.
    await getDatabase().execute(sql`DELETE FROM auth_rate_limits WHERE window_started_at < now() - interval '1 day'`);
  }
  return attempts <= rule.limit;
}

/** Reports whether `key` already reached its limit in the current window, without counting an attempt. */
export async function isRateLimited(key: string, rule: RateLimitRule): Promise<boolean> {
  const windowSeconds = Math.ceil(rule.windowMs / 1000);
  const result = await getDatabase().execute<{ attempts: number }>(sql`
    SELECT attempts FROM auth_rate_limits
    WHERE key = ${key} AND window_started_at > now() - make_interval(secs => ${windowSeconds})
  `);
  return Number(result.rows[0]?.attempts ?? 0) >= rule.limit;
}

export function tooManyAttemptsResponse(rule: RateLimitRule): NextResponse {
  return NextResponse.json(
    { error: 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.' },
    { status: 429, headers: { 'retry-after': String(Math.ceil(rule.windowMs / 1000)) } },
  );
}

/** Returns a 429 response when any of the given keys is over its limit, or null when allowed. */
export async function rateLimitExceeded(
  checks: readonly { readonly key: string; readonly rule: RateLimitRule }[],
): Promise<NextResponse | null> {
  for (const { key, rule } of checks) {
    if (!(await consumeRateLimit(key, rule))) return tooManyAttemptsResponse(rule);
  }
  return null;
}

/**
 * Resolves the client IP behind trusted edge proxies (Cloudflare, Google Cloud Run / GFE).
 * - Prefers `cf-connecting-ip` when traffic is proxied through Cloudflare.
 * - Otherwise uses the rightmost hop of `x-forwarded-for`, which is appended by the
 *   platform's trusted reverse proxy (e.g., Google Frontend on Cloud Run) and cannot
 *   be spoofed by prepending fake client-supplied entries.
 */
export function clientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const hops = forwarded
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    const trustedHop = hops.at(-1);
    if (trustedHop) return trustedHop;
  }

  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}
