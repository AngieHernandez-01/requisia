import { NextResponse } from 'next/server.js';
import { clientIp, RATE_LIMITS, rateLimitExceeded } from '../../../../features/auth/rate-limit.ts';
import { parseRegisterInput } from '../../../../features/auth/crypto.ts';
import { registerUser, setSessionCookie } from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let input: ReturnType<typeof parseRegisterInput>;
  try {
    input = parseRegisterInput(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Datos de registro no válidos' },
      { status: 400 },
    );
  }
  try {
    const limited = await rateLimitExceeded([{ key: `register:ip:${clientIp(request)}`, rule: RATE_LIMITS.registerPerIp }]);
    if (limited) return limited;
    const outcome = await registerUser(input);
    if (outcome.result === 'email_exists') {
      return NextResponse.json({ error: 'Ya existe una cuenta registrada con este correo' }, { status: 409 });
    }
    const response = NextResponse.json({ user: outcome.user }, { status: 201 });
    setSessionCookie(response, outcome.session.token, outcome.session.expiresAt);
    return response;
  } catch {
    return NextResponse.json({ error: 'No se pudo completar el registro' }, { status: 503 });
  }
}
