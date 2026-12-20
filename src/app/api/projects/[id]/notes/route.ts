import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../features/auth/project-access.ts';
import { readProject, saveProjectNote } from '../../../../../features/discovery/repository.ts';
import { parseProjectNoteInput, projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function POST(request: Request, context: { params: Promise<{ id?: string }> }) {
  let id: string;
  try { id = projectIdFromRoute((await context.params).id); }
  catch { return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 }); }
  let input: ReturnType<typeof parseProjectNoteInput>;
  try { input = parseProjectNoteInput(await request.json()); }
  catch (error) {
    return NextResponse.json({ error: error instanceof SyntaxError ? 'El cuerpo de la solicitud no contiene JSON válido' : error instanceof Error ? error.message : 'Datos de la nota no válidos' }, { status: 400 });
  }
  const denied = await denyProjectAccess(id);
  if (denied) return denied;
  try {
    if (!await readProject(id)) return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    return NextResponse.json(await saveProjectNote(id, input), { status: 201 });
  } catch (error) {
    if (error instanceof Error && (error.message === 'No se encontró una fuente de este proyecto' || error.message === 'No se encontró una pregunta de este proyecto')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const databaseError = error as { code?: unknown; cause?: { code?: unknown } } | null;
    const code = databaseError?.code ?? databaseError?.cause?.code;
    if (code === '23503') return NextResponse.json({ error: 'La fuente o pregunta debe pertenecer a este proyecto' }, { status: 400 });
    return NextResponse.json({ error: 'No se pudo guardar la nota' }, { status: 503 });
  }
}
