import { NextResponse } from 'next/server.js';
import { updateProjectRequirement } from '../../../../../../features/discovery/repository.ts';
import { parseRequirementInput, projectIdFromRoute, requirementIdFromRoute } from '../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PATCH(request: Request, context: { params: Promise<{ id?: string; requirementId?: string }> }) {
  let projectId: string;
  let requirementId: number;
  let input;
  let body: unknown;
  try {
    projectId = projectIdFromRoute((await context.params).id);
    requirementId = requirementIdFromRoute((await context.params).requirementId);
    body = await request.json();
    input = parseRequirementInput(body);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Datos del requisito no válidos' }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  const fields = {
    kind: Object.hasOwn(record, 'kind'),
    sourceId: Object.hasOwn(record, 'sourceId'),
    acceptanceCriterion: Object.hasOwn(record, 'acceptanceCriterion'),
  };
  try {
    const requirement = await updateProjectRequirement(projectId, requirementId, input, fields);
    return requirement
      ? NextResponse.json(requirement)
      : NextResponse.json({ error: 'No se encontró el requisito en este proyecto' }, { status: 404 });
  } catch (error) {
    if (error instanceof Error && error.message === 'No se encontró una fuente de este proyecto') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'El almacenamiento de requisitos no está disponible' }, { status: 503 });
  }
}
