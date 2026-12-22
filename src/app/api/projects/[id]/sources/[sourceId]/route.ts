import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../../features/auth/project-access.ts';
import { deleteProjectSource, updateProjectSource } from '../../../../../../features/discovery/repository.ts';
import { parseProjectSourceInput, projectIdFromRoute, sourceIdFromRoute } from '../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PATCH(request: Request, context: { params: Promise<{ id?: string; sourceId?: string }> }) {
  let projectId: string;
  let sourceId: string;
  let input: ReturnType<typeof parseProjectSourceInput>;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    sourceId = sourceIdFromRoute(params.sourceId);
    input = parseProjectSourceInput(await request.json());
  } catch (error) {
    const message = error instanceof SyntaxError
      ? 'El cuerpo de la solicitud no contiene JSON válido'
      : error instanceof Error ? error.message : 'Datos de la fuente no válidos';
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const updated = await updateProjectSource(projectId, sourceId, input);
    return updated
      ? NextResponse.json(updated)
      : NextResponse.json({ error: 'No se encontró la fuente en este proyecto' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'No se pudo actualizar la fuente' }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id?: string; sourceId?: string }> }) {
  let projectId: string;
  let sourceId: string;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    sourceId = sourceIdFromRoute(params.sourceId);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'ID no válido' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const result = await deleteProjectSource(projectId, sourceId);
    if (result.result === 'missing') return NextResponse.json({ error: 'No se encontró la fuente en este proyecto' }, { status: 404 });
    if (result.result === 'in_use') {
      return NextResponse.json({ error: 'No se puede eliminar la fuente porque está vinculada a notas o requisitos. Quita esas referencias primero.' }, { status: 409 });
    }
    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: 'No se pudo eliminar la fuente' }, { status: 503 });
  }
}
