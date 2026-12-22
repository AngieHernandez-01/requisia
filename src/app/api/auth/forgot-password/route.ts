import { NextResponse } from 'next/server.js';
import { parseForgotPasswordInput } from '../../../../features/auth/crypto.ts';
import { sendPasswordResetEmail } from '../../../../features/auth/mailer.ts';
import { clientIp, RATE_LIMITS, rateLimitExceeded } from '../../../../features/auth/rate-limit.ts';
import { createPasswordResetToken, getAppBaseUrl } from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

const GENERIC_SUCCESS_MESSAGE =
  'Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu contraseña (vence en 30 minutos).';

export async function POST(request: Request) {
  let input: ReturnType<typeof parseForgotPasswordInput>;
  try {
    input = parseForgotPasswordInput(await request.json());
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof SyntaxError
            ? 'El cuerpo de la solicitud no contiene JSON válido'
            : error instanceof Error
              ? error.message
              : 'Correo electrónico no válido',
      },
      { status: 400 },
    );
  }

  try {
    const ip = clientIp(request);
    const limited = await rateLimitExceeded([
      { key: `pwreset:ip:${ip}`, rule: RATE_LIMITS.passwordResetPerIp },
      { key: `pwreset:email:${input.email}`, rule: RATE_LIMITS.passwordResetPerEmail },
    ]);
    if (limited) return limited;

    const created = await createPasswordResetToken(input.email);
    if (created) {
      const baseUrl = getAppBaseUrl(request.url);
      const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(created.token)}`;
      await sendPasswordResetEmail({
        to: created.user.email,
        name: created.user.name,
        resetUrl,
      });
    }

    return NextResponse.json({ ok: true, message: GENERIC_SUCCESS_MESSAGE });
  } catch {
    return NextResponse.json(
      { error: 'No se pudo procesar la solicitud en este momento. Inténtalo nuevamente.' },
      { status: 503 },
    );
  }
}
