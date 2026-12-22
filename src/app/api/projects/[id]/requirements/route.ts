import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../features/auth/project-access.ts';
import { saveProjectRequirement } from '../../../../../features/discovery/repository.ts';
import { parseRequirementInput, projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function POST(request: Request, context: { params: Promise<{ id?: string }> }) {
  let projectId: string;
  let input: ReturnType<typeof parseRequirementInput>;
  try {
    projectId = projectIdFromRoute((await context.params).id);
    input = parseRequirementInput(await request.json());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Datos del requisito no válidos' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const requirement = await saveProjectRequirement(projectId, input);
    return requirement
      ? NextResponse.json(requirement, { status: 201 })
      : NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
  } catch (error) {
    if (error instanceof Error && error.message === 'No se encontró una fuente de este proyecto') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'El almacenamiento de requisitos no está disponible' }, { status: 503 });
  }
}
