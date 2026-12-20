import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../../features/auth/project-access.ts';
import { deleteProjectQuestion, updateProjectQuestion } from '../../../../../../features/discovery/repository.ts';
import { parseQuestionInput, projectIdFromRoute, questionIdFromRoute } from '../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PATCH(request: Request, context: { params: Promise<{ id?: string; questionId?: string }> }) {
  let projectId: string;
  let questionId: string;
  let input: ReturnType<typeof parseQuestionInput>;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    questionId = questionIdFromRoute(params.questionId);
    input = parseQuestionInput(await request.json());
  } catch (error) {
    const message = error instanceof SyntaxError
      ? 'El cuerpo de la solicitud no contiene JSON válido'
      : error instanceof Error ? error.message : 'Datos de la pregunta no válidos';
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const updated = await updateProjectQuestion(projectId, questionId, input.prompt);
    return updated
      ? NextResponse.json(updated)
      : NextResponse.json({ error: 'No se encontró la pregunta en este proyecto' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'No se pudo actualizar la pregunta' }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id?: string; questionId?: string }> }) {
  let projectId: string;
  let questionId: string;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    questionId = questionIdFromRoute(params.questionId);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'ID no válido' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const result = await deleteProjectQuestion(projectId, questionId);
    if (result.result === 'missing') return NextResponse.json({ error: 'No se encontró la pregunta en este proyecto' }, { status: 404 });
    if (result.result === 'in_use') {
      return NextResponse.json({ error: 'No se puede eliminar la pregunta porque está vinculada a notas o requisitos. Quita esos vínculos primero.' }, { status: 409 });
    }
    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: 'No se pudo eliminar la pregunta' }, { status: 503 });
  }
}
