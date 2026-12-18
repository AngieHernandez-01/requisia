import { NextResponse } from 'next/server.js';
import { resolveActor } from '../../../../features/auth/session.ts';
import { seedExampleProject } from '../../../../features/discovery/repository.ts';

export const runtime = 'nodejs';

export async function POST() {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') {
    return NextResponse.json({ error: 'Inicia sesión para cargar el proyecto de ejemplo' }, { status: 401 });
  }
  try {
    const created = await seedExampleProject(actor.userId);
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'No se pudo cargar el proyecto de ejemplo' }, { status: 503 });
  }
}
