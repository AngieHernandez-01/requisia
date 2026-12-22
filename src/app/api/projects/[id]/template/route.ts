import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../features/auth/project-access.ts';
import { updateProjectTemplate } from '../../../../../features/discovery/repository.ts';
import { parseProjectTemplateUpdateInput, projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PUT(request: Request, context: { params: Promise<{ id?: string }> }) {
  let projectId: string;
  let input: ReturnType<typeof parseProjectTemplateUpdateInput>;
  try {
    projectId = projectIdFromRoute((await context.params).id);
    input = parseProjectTemplateUpdateInput(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Datos de plantilla no válidos' },
      { status: 400 },
    );
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const updated = await updateProjectTemplate(projectId, input);
    return updated
      ? NextResponse.json(updated)
      : NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'No se pudo actualizar la plantilla del proyecto' }, { status: 503 });
  }
}
