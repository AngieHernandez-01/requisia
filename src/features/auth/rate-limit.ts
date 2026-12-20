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
  loginPerEmail: { limit: 10, windowMs: FIFTEEN_MINUTES },
  loginPerIp: { limit: 30, windowMs: FIFTEEN_MINUTES },
  registerPerIp: { limit: 5, windowMs: ONE_HOUR },
  passwordChangePerUser: { limit: 5, windowMs: FIFTEEN_MINUTES },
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

/** Returns a 429 response when any of the given keys is over its limit, or null when allowed. */
export async function rateLimitExceeded(
  checks: readonly { readonly key: string; readonly rule: RateLimitRule }[],
): Promise<NextResponse | null> {
  for (const { key, rule } of checks) {
    if (!(await consumeRateLimit(key, rule))) {
      return NextResponse.json(
        { error: 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.' },
        { status: 429, headers: { 'retry-after': String(Math.ceil(rule.windowMs / 1000)) } },
      );
    }
  }
  return null;
}

// shortcut: trusts the first X-Forwarded-For hop, which a client can spoof; per-email/per-user limits still hold. Use the proxy's trusted hop if IP limits must be strict.
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip')?.trim() || 'unknown';
}
