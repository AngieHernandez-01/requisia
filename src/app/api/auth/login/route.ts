import { NextResponse } from 'next/server.js';
import { clientIp, RATE_LIMITS, rateLimitExceeded } from '../../../../features/auth/rate-limit.ts';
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
    const limited = await rateLimitExceeded([
      { key: `login:email:${input.email}`, rule: RATE_LIMITS.loginPerEmail },
      { key: `login:ip:${clientIp(request)}`, rule: RATE_LIMITS.loginPerIp },
    ]);
    if (limited) return limited;
    const outcome = await authenticateUser(input);
    if (outcome.result === 'invalid_credentials') {
      return NextResponse.json({ error: 'Correo o contraseña incorrectos' }, { status: 401 });
    }
    const response = NextResponse.json({ user: outcome.user }, { status: 200 });
    setSessionCookie(response, outcome.session.token, outcome.session.expiresAt);
    return response;
  } catch {
    return NextResponse.json({ error: 'No se pudo iniciar sesión' }, { status: 503 });
  }
}
