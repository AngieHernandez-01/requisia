import { NextResponse } from 'next/server.js';
import { resolveActor } from '../../../features/auth/session.ts';
import { listProjects, saveProject } from '../../../features/discovery/repository.ts';
import { parseProjectInput } from '../../../features/discovery/web.ts';

export const runtime = 'nodejs';
export async function GET() {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') {
    return NextResponse.json({ error: 'Inicia sesión para ver tus proyectos' }, { status: 401 });
  }
  try { return NextResponse.json(await listProjects(actor.userId)); }
  catch { return NextResponse.json({ error: 'El almacenamiento de proyectos no está disponible' }, { status: 503 }); }
}
export async function POST(request: Request) {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') {
    return NextResponse.json({ error: 'Inicia sesión para crear proyectos' }, { status: 401 });
  }
  let input: ReturnType<typeof parseProjectInput>;
  try { input = parseProjectInput(await request.json()); }
  catch (error) { return NextResponse.json({ error: error instanceof SyntaxError ? 'El cuerpo de la solicitud no contiene JSON válido' : error instanceof Error ? error.message : 'Datos del proyecto no válidos' }, { status: 400 }); }
  try { return NextResponse.json(await saveProject(input, actor.userId), { status: 201 }); }
  catch { return NextResponse.json({ error: 'No se pudo guardar el proyecto' }, { status: 503 }); }
}
