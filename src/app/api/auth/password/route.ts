import { NextResponse } from 'next/server.js';
import { RATE_LIMITS, rateLimitExceeded } from '../../../../features/auth/rate-limit.ts';
import { parsePasswordChangeInput } from '../../../../features/auth/crypto.ts';
import { getCurrentUserProfile, updateUserPassword } from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Inicia sesión para actualizar tu contraseña' }, { status: 401 });
  }
  let input: ReturnType<typeof parsePasswordChangeInput>;
  try {
    input = parsePasswordChangeInput(await request.json(), profile.hasPassword);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof SyntaxError ? 'El cuerpo de la solicitud no contiene JSON válido' : error instanceof Error ? error.message : 'Datos de contraseña no válidos' },
      { status: 400 },
    );
  }
  try {
    const limited = await rateLimitExceeded([{ key: `password:user:${profile.id}`, rule: RATE_LIMITS.passwordChangePerUser }]);
    if (limited) return limited;
    const outcome = await updateUserPassword(profile.id, input);
    if (outcome.result === 'invalid_current_password') {
      return NextResponse.json({ error: 'La contraseña actual no es correcta' }, { status: 400 });
    }
    if (outcome.result === 'not_found') {
      return NextResponse.json({ error: 'No se encontró la cuenta' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'No se pudo actualizar la contraseña' }, { status: 503 });
  }
}
