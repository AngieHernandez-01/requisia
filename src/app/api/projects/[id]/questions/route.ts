import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../features/auth/project-access.ts';
import { readProject, saveQuestion } from '../../../../../features/discovery/repository.ts';
import { parseQuestionInput, projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';
export async function POST(request: Request, context: { params: Promise<{ id?: string }> }) {
  let id: string;
  try { id = projectIdFromRoute((await context.params).id); }
  catch { return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 }); }
  let input: ReturnType<typeof parseQuestionInput>;
  try { input = parseQuestionInput(await request.json()); }
  catch (error) { return NextResponse.json({ error: error instanceof SyntaxError ? 'El cuerpo de la solicitud no contiene JSON válido' : error instanceof Error ? error.message : 'Datos de la pregunta no válidos' }, { status: 400 }); }
  const denied = await denyProjectAccess(id);
  if (denied) return denied;
  try {
    const project = await readProject(id);
    if (!project) return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    return NextResponse.json(await saveQuestion(project, input.prompt), { status: 201 });
  } catch { return NextResponse.json({ error: 'No se pudo guardar la pregunta' }, { status: 503 }); }
}
