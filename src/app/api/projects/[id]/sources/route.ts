import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../features/auth/project-access.ts';
import { listProjectSources, readProject, saveProjectSource } from '../../../../../features/discovery/repository.ts';
import { parseProjectSourceInput, projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function GET(_request: Request, context: { params: Promise<{ id?: string }> }) {
  let id: string;
  try { id = projectIdFromRoute((await context.params).id); }
  catch { return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 }); }
  const denied = await denyProjectAccess(id);
  if (denied) return denied;
  try {
    if (!await readProject(id)) return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    return NextResponse.json(await listProjectSources(id));
  } catch { return NextResponse.json({ error: 'El almacenamiento de fuentes no está disponible' }, { status: 503 }); }
}

export async function POST(request: Request, context: { params: Promise<{ id?: string }> }) {
  let id: string;
  try { id = projectIdFromRoute((await context.params).id); }
  catch { return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 }); }
  let input: ReturnType<typeof parseProjectSourceInput>;
  try { input = parseProjectSourceInput(await request.json()); }
  catch (error) {
    return NextResponse.json({ error: error instanceof SyntaxError ? 'El cuerpo de la solicitud no contiene JSON válido' : error instanceof Error ? error.message : 'Datos de la fuente no válidos' }, { status: 400 });
  }
  const denied = await denyProjectAccess(id);
  if (denied) return denied;
  try {
    if (!await readProject(id)) return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    return NextResponse.json(await saveProjectSource(id, input), { status: 201 });
  } catch { return NextResponse.json({ error: 'No se pudo guardar la fuente' }, { status: 503 }); }
}
