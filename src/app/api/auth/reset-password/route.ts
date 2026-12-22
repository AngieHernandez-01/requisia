import { NextResponse } from 'next/server.js';
import { parseResetPasswordInput } from '../../../../features/auth/crypto.ts';
import { clientIp, RATE_LIMITS, rateLimitExceeded } from '../../../../features/auth/rate-limit.ts';
import { clearSessionCookie, consumePasswordResetToken } from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let input: ReturnType<typeof parseResetPasswordInput>;
  try {
    input = parseResetPasswordInput(await request.json());
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof SyntaxError
            ? 'El cuerpo de la solicitud no contiene JSON válido'
            : error instanceof Error
              ? error.message
              : 'Datos de restablecimiento no válidos',
      },
      { status: 400 },
    );
  }

  try {
    const ip = clientIp(request);
    const limited = await rateLimitExceeded([
      { key: `pwreset-confirm:ip:${ip}`, rule: RATE_LIMITS.passwordResetPerIp },
    ]);
    if (limited) return limited;

    const outcome = await consumePasswordResetToken(input.token, input.newPassword);
    if (outcome.result === 'invalid_or_expired') {
      return NextResponse.json(
        { error: 'El enlace de recuperación no es válido o ya venció. Solicita uno nuevo.' },
        { status: 400 },
      );
    }

    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response);
    return response;
  } catch {
    return NextResponse.json(
      { error: 'No se pudo restablecer la contraseña. Inténtalo nuevamente.' },
      { status: 503 },
    );
  }
}
