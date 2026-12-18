import { NextResponse } from 'next/server.js';
import { resolveActor } from '../../../../features/auth/session.ts';
import { deleteProject, readProject, updateProjectContext } from '../../../../features/discovery/repository.ts';
import { parseProjectContextUpdateInput, projectIdFromRoute } from '../../../../features/discovery/web.ts';

export const runtime = 'nodejs';
export async function GET(_request: Request, context: { params: Promise<{ id?: string }> }) {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  let id: string;
  try { id = projectIdFromRoute((await context.params).id); }
  catch { return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 }); }
  try {
    const project = await readProject(id, actor.userId);
    return project ? NextResponse.json(project) : NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
  } catch { return NextResponse.json({ error: 'El almacenamiento de proyectos no está disponible' }, { status: 503 }); }
}

export async function PATCH(request: Request, context: { params: Promise<{ id?: string }> }) {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  let id: string;
  try { id = projectIdFromRoute((await context.params).id); }
  catch { return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 }); }
  let input: ReturnType<typeof parseProjectContextUpdateInput>;
  try { input = parseProjectContextUpdateInput(await request.json()); }
  catch (error) {
    return NextResponse.json({ error: error instanceof SyntaxError ? 'El cuerpo de la solicitud no contiene JSON válido' : error instanceof Error ? error.message : 'Datos del contexto no válidos' }, { status: 400 });
  }
  try {
    const owned = await readProject(id, actor.userId);
    if (!owned) return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    const updated = await updateProjectContext(id, input);
    return updated ? new NextResponse(null, { status: 204 }) : NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
  } catch { return NextResponse.json({ error: 'No se pudo actualizar el contexto del proyecto' }, { status: 503 }); }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id?: string }> }) {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  let id: string;
  try { id = projectIdFromRoute((await context.params).id); }
  catch { return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 }); }
  try {
    const owned = await readProject(id, actor.userId);
    if (!owned) return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    const deleted = await deleteProject(id);
    return deleted ? new NextResponse(null, { status: 204 }) : NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
  } catch { return NextResponse.json({ error: 'No se pudo eliminar el proyecto' }, { status: 503 }); }
}
