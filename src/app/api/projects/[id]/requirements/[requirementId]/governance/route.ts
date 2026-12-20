import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../../../features/auth/project-access.ts';
import { saveRequirementGovernance } from '../../../../../../../features/discovery/repository.ts';
import {
  parseRequirementGovernanceInput,
  projectIdFromRoute,
  requirementIdFromRoute,
} from '../../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PUT(request: Request, context: { params: Promise<{ id?: string; requirementId?: string }> }) {
  let projectId: string;
  let requirementId: number;
  let input: ReturnType<typeof parseRequirementGovernanceInput>;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    requirementId = requirementIdFromRoute(params.requirementId);
    input = parseRequirementGovernanceInput(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Datos de ciclo y dependencias no válidos' },
      { status: 400 },
    );
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const updated = await saveRequirementGovernance(projectId, requirementId, input);
    return updated
      ? NextResponse.json(updated)
      : NextResponse.json({ error: 'No se encontró el requisito en este proyecto' }, { status: 404 });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('sí mismo') || error.message.includes('este proyecto'))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'No se pudo guardar el ciclo y dependencias' }, { status: 503 });
  }
}
