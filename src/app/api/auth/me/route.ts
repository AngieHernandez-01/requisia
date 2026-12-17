import { NextResponse } from 'next/server.js';
import { getCurrentUser } from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}
