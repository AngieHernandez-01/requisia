import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../features/auth/project-access.ts';
import { saveProjectGlossary } from '../../../../../features/discovery/repository.ts';
import { parseProjectGlossaryInput, projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PUT(request: Request, context: { params: Promise<{ id?: string }> }) {
  let projectId: string;
  let terms: ReturnType<typeof parseProjectGlossaryInput>;
  try {
    projectId = projectIdFromRoute((await context.params).id);
    terms = parseProjectGlossaryInput(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Datos del glosario no válidos' },
      { status: 400 },
    );
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const updated = await saveProjectGlossary(projectId, terms);
    return updated
      ? NextResponse.json(updated)
      : NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'No se pudo guardar el glosario del proyecto' }, { status: 503 });
  }
}
