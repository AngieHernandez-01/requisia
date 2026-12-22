import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../features/auth/project-access.ts';
import { saveProjectGovernance } from '../../../../../features/discovery/repository.ts';
import { parseProjectGovernanceInput, projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PUT(request: Request, context: { params: Promise<{ id?: string }> }) {
  let projectId: string;
  let patch: ReturnType<typeof parseProjectGovernanceInput>;
  try {
    projectId = projectIdFromRoute((await context.params).id);
    patch = parseProjectGovernanceInput(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Datos de gobernanza no válidos' },
      { status: 400 },
    );
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const updated = await saveProjectGovernance(projectId, patch);
    return updated
      ? NextResponse.json(updated)
      : NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'No se pudo guardar la gobernanza del proyecto' }, { status: 503 });
  }
}
