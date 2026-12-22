import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../../../features/auth/project-access.ts';
import { replaceRequirementQuestionLinks } from '../../../../../../../features/discovery/repository.ts';
import { parseRequirementQuestionLinksInput, projectIdFromRoute, requirementIdFromRoute } from '../../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PUT(request: Request, context: { params: Promise<{ id?: string; requirementId?: string }> }) {
  let projectId: string;
  let requirementId: number;
  let input: ReturnType<typeof parseRequirementQuestionLinksInput>;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    requirementId = requirementIdFromRoute(params.requirementId);
    input = parseRequirementQuestionLinksInput(await request.json());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Datos de preguntas no válidos' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const links = await replaceRequirementQuestionLinks(projectId, requirementId, input);
    return links
      ? NextResponse.json(links)
      : NextResponse.json({ error: 'No se encontró el requisito en este proyecto' }, { status: 404 });
  } catch (error) {
    if (error instanceof Error && error.message === 'No se encontró una pregunta de este proyecto') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'El almacenamiento de preguntas vinculadas no está disponible' }, { status: 503 });
  }
}
