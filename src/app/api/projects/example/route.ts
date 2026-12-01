import { NextResponse } from 'next/server.js';
import { seedExampleProject } from '../../../../features/discovery/repository.ts';

export const runtime = 'nodejs';

export async function POST() {
  try {
    const created = await seedExampleProject();
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'No se pudo cargar el proyecto de ejemplo' }, { status: 503 });
  }
}
