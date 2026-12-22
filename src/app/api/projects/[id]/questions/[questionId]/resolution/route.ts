import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../../../features/auth/project-access.ts';
import { reopenProjectQuestion, resolveProjectQuestion } from '../../../../../../../features/discovery/repository.ts';
import { parseQuestionResolutionInput, projectIdFromRoute, questionIdFromRoute } from '../../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function POST(request: Request, context: { params: Promise<{ id?: string; questionId?: string }> }) {
  let projectId: string;
  let questionId: string;
  let input: ReturnType<typeof parseQuestionResolutionInput>;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    questionId = questionIdFromRoute(params.questionId);
    input = parseQuestionResolutionInput(await request.json());
  } catch (error) {
    const message = error instanceof SyntaxError
      ? 'El cuerpo de la solicitud no contiene JSON válido'
      : error instanceof Error ? error.message : 'Datos de la respuesta no válidos';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const result = await resolveProjectQuestion(projectId, questionId, input);
    if (result.result === 'missing') return NextResponse.json({ error: 'No se encontró la pregunta en este proyecto' }, { status: 404 });
    if (result.result === 'already_resolved') return NextResponse.json({ error: 'La pregunta ya está resuelta' }, { status: 409 });
    return NextResponse.json(result.question, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'No se pudo guardar la respuesta de la pregunta' }, { status: 503 });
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
    const result = await reopenProjectQuestion(projectId, questionId);
    if (result.result === 'missing') return NextResponse.json({ error: 'No se encontró la pregunta en este proyecto' }, { status: 404 });
    if (result.result === 'already_open') return NextResponse.json({ error: 'La pregunta ya está abierta' }, { status: 409 });
    return NextResponse.json(result.question, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'No se pudo reabrir la pregunta' }, { status: 503 });
  }
}
