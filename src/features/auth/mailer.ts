export function isEmailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function resolveFromAddress(): string {
  return process.env.EMAIL_FROM?.trim() || 'Requisia <onboarding@resend.dev>';
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export async function sendPasswordResetEmail(input: {
  readonly to: string;
  readonly name: string;
  readonly resetUrl: string;
}): Promise<{ delivered: boolean; mode: 'resend' | 'console' | 'unconfigured' }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[Requisia · Password Reset DEV] Para: ${input.to} | Enlace (30 min): ${input.resetUrl}`);
      return { delivered: true, mode: 'console' };
    }
    console.warn('[Requisia · Mailer] RESEND_API_KEY no está configurado; no se pudo enviar el correo de recuperación.');
    return { delivered: false, mode: 'unconfigured' };
  }

  const safeName = escapeHtml(input.name);
  const safeUrl = escapeHtml(input.resetUrl);

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;line-height:1.55">
      <h2 style="margin:0 0 12px;font-size:20px;color:#111827">Restablece tu contraseña en Requisia</h2>
      <p style="margin:0 0 16px">Hola ${safeName},</p>
      <p style="margin:0 0 20px">Recibimos una solicitud para cambiar la contraseña de tu cuenta. Haz clic en el siguiente botón para elegir una nueva contraseña:</p>
      <p style="margin:0 0 24px">
        <a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600">
          Restablecer contraseña
        </a>
      </p>
      <p style="margin:0 0 10px;font-size:13px;color:#475569">Este enlace vence en <strong>30 minutos</strong> y solo puede usarse una vez.</p>
      <p style="margin:0;font-size:13px;color:#64748b">Si no solicitaste este cambio, puedes ignorar este correo con tranquilidad.</p>
    </div>
  `.trim();

  const text = [
    `Hola ${input.name},`,
    '',
    'Recibimos una solicitud para restablecer tu contraseña en Requisia.',
    `Abre este enlace (vence en 30 minutos): ${input.resetUrl}`,
    '',
    'Si no solicitaste este cambio, ignora este mensaje.',
  ].join('\n');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: resolveFromAddress(),
      to: [input.to],
      subject: 'Restablece tu contraseña · Requisia',
      html,
      text,
    }),
  });

  if (!response.ok) {
    console.error('[Requisia · Mailer] Error enviando correo con Resend:', response.status);
    return { delivered: false, mode: 'resend' };
  }

  return { delivered: true, mode: 'resend' };
}
