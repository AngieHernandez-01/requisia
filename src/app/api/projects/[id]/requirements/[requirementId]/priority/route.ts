import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../../../features/auth/project-access.ts';
import { saveRequirementPriority } from '../../../../../../../features/discovery/repository.ts';
import { parseRequirementPriorityInput, projectIdFromRoute, requirementIdFromRoute } from '../../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PUT(request: Request, context: { params: Promise<{ id?: string; requirementId?: string }> }) {
  let projectId: string;
  let requirementId: number;
  let input: ReturnType<typeof parseRequirementPriorityInput>;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    requirementId = requirementIdFromRoute(params.requirementId);
    input = parseRequirementPriorityInput(await request.json());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Datos de prioridad no válidos' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const priority = await saveRequirementPriority(projectId, requirementId, input);
    return priority
      ? NextResponse.json(priority)
      : NextResponse.json({ error: 'No se encontró el requisito en este proyecto' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'El almacenamiento de prioridades no está disponible' }, { status: 503 });
  }
}
