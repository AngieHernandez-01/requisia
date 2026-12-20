import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../features/auth/project-access.ts';
import { renameProject } from '../../../../../features/discovery/repository.ts';
import { parseProjectNameInput, projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function PUT(request: Request, context: { params: Promise<{ id?: string }> }) {
  let id: string;
  try {
    id = projectIdFromRoute((await context.params).id);
  } catch {
    return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 });
  }

  let input: { name: string };
  try {
    input = parseProjectNameInput(await request.json());
  } catch (error) {
    const message = error instanceof SyntaxError
      ? 'El cuerpo de la solicitud no contiene JSON válido'
      : error instanceof Error ? error.message : 'Datos del proyecto no válidos';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const denied = await denyProjectAccess(id);
  if (denied) return denied;
  try {
    const updated = await renameProject(id, input.name);
    return updated
      ? NextResponse.json(updated)
      : NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'No se pudo renombrar el proyecto' }, { status: 503 });
  }
}
