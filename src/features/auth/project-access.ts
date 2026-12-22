import { NextResponse } from 'next/server.js';
import { isProjectAccessible } from '../discovery/repository.ts';
import { resolveActor } from './session.ts';

/** Returns an error response when the current actor may not touch the project, or null when access is granted. */
export async function denyProjectAccess(projectId: string): Promise<NextResponse | null> {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  try {
    // 404 (not 403) so other users' project IDs are not confirmed to exist.
    if (!(await isProjectAccessible(projectId, actor.userId))) {
      return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    }
  } catch {
    return NextResponse.json({ error: 'El almacenamiento de proyectos no está disponible' }, { status: 503 });
  }
  return null;
}
