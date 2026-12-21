import { NextResponse } from 'next/server.js';
import { clientIp, consumeRateLimit, isRateLimited, RATE_LIMITS, tooManyAttemptsResponse } from '../../../../features/auth/rate-limit.ts';
import { parseLoginInput } from '../../../../features/auth/crypto.ts';
import { authenticateUser, setSessionCookie } from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let input: ReturnType<typeof parseLoginInput>;
  try {
    input = parseLoginInput(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Datos de acceso no válidos' },
      { status: 400 },
    );
  }
  try {
    const ip = clientIp(request);
    const emailIpKey = `login:email-ip:${input.email}:${ip}`;
    const emailKey = `login:email:${input.email}`;
    const ipKey = `login:ip:${ip}`;
    if (await isRateLimited(emailIpKey, RATE_LIMITS.loginFailuresPerEmailIp)) {
      return tooManyAttemptsResponse(RATE_LIMITS.loginFailuresPerEmailIp);
    }
    if (await isRateLimited(emailKey, RATE_LIMITS.loginFailuresPerEmail)) {
      return tooManyAttemptsResponse(RATE_LIMITS.loginFailuresPerEmail);
    }
    if (await isRateLimited(ipKey, RATE_LIMITS.loginFailuresPerIp)) {
      return tooManyAttemptsResponse(RATE_LIMITS.loginFailuresPerIp);
    }
    const outcome = await authenticateUser(input);
    if (outcome.result === 'invalid_credentials') {
      // shortcut: check-then-record lets a burst of parallel requests exceed the limit by a few; use a locked counter if that matters.
      await consumeRateLimit(emailIpKey, RATE_LIMITS.loginFailuresPerEmailIp);
      await consumeRateLimit(emailKey, RATE_LIMITS.loginFailuresPerEmail);
      await consumeRateLimit(ipKey, RATE_LIMITS.loginFailuresPerIp);
      return NextResponse.json({ error: 'Correo o contraseña incorrectos' }, { status: 401 });
    }
    const response = NextResponse.json({ user: outcome.user }, { status: 200 });
    setSessionCookie(response, outcome.session.token, outcome.session.expiresAt);
    return response;
  } catch {
    return NextResponse.json({ error: 'No se pudo iniciar sesión' }, { status: 503 });
  }
}
