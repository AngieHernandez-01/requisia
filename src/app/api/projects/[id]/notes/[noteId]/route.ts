import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../../features/auth/project-access.ts';
import { deleteProjectNote, updateProjectNote } from '../../../../../../features/discovery/repository.ts';
import { noteIdFromRoute, parseProjectNoteInput, projectIdFromRoute } from '../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PATCH(request: Request, context: { params: Promise<{ id?: string; noteId?: string }> }) {
  let projectId: string;
  let noteId: string;
  let input: ReturnType<typeof parseProjectNoteInput>;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    noteId = noteIdFromRoute(params.noteId);
    input = parseProjectNoteInput(await request.json());
  } catch (error) {
    const message = error instanceof SyntaxError
      ? 'El cuerpo de la solicitud no contiene JSON válido'
      : error instanceof Error ? error.message : 'Datos de la nota no válidos';
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const updated = await updateProjectNote(projectId, noteId, input);
    return updated
      ? NextResponse.json(updated)
      : NextResponse.json({ error: 'No se encontró la nota en este proyecto' }, { status: 404 });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('fuente') || error.message.includes('pregunta'))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'No se pudo actualizar la nota' }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id?: string; noteId?: string }> }) {
  let projectId: string;
  let noteId: string;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    noteId = noteIdFromRoute(params.noteId);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'ID no válido' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const deleted = await deleteProjectNote(projectId, noteId);
    return deleted
      ? new NextResponse(null, { status: 204 })
      : NextResponse.json({ error: 'No se encontró la nota en este proyecto' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'No se pudo eliminar la nota' }, { status: 503 });
  }
}
