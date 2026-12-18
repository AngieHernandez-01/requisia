import { NextResponse } from 'next/server.js';
import { clearSessionCookie, deleteCurrentSession } from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function POST() {
  await deleteCurrentSession();
  const response = NextResponse.json({ ok: true }, { status: 200 });
  clearSessionCookie(response);
  return response;
}
