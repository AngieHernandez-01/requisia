import { NextResponse } from 'next/server.js';
import { clearSessionCookie, getCurrentUser, revokeAllUserSessions } from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'No hay una sesión activa' }, { status: 401 });
  }
  await revokeAllUserSessions(user.id);
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
