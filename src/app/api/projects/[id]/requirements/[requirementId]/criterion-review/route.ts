import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../../../features/auth/project-access.ts';
import { confirmCriterionReview } from '../../../../../../../features/discovery/repository.ts';
import { parseCriterionReviewInput, projectIdFromRoute, requirementIdFromRoute } from '../../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PUT(request: Request, context: { params: Promise<{ id?: string; requirementId?: string }> }) {
  let projectId: string;
  let requirementId: number;
  let input: { revision: number };
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    requirementId = requirementIdFromRoute(params.requirementId);
    input = parseCriterionReviewInput(await request.json());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Datos de revisión no válidos' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const result = await confirmCriterionReview(projectId, requirementId, input.revision);
    if (result.result === 'confirmed') return NextResponse.json(result.requirement);
    if (result.result === 'missing') return NextResponse.json({ error: 'No se encontró el requisito en este proyecto' }, { status: 404 });
    return NextResponse.json({ error: 'El criterio cambió o ya no está pendiente de revisión' }, { status: 409 });
  } catch {
    return NextResponse.json({ error: 'El almacenamiento de revisión no está disponible' }, { status: 503 });
  }
}
