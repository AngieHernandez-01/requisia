import { NextResponse } from 'next/server.js';
import { resolveActor } from '../../../../features/auth/session.ts';
import {
  MAX_IMPORT_JSON_BYTES,
  parseProjectImportPayload,
} from '../../../../features/discovery/project-transfer.ts';
import { importProjectFromPayload } from '../../../../features/discovery/repository.ts';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') {
    return NextResponse.json({ error: 'Inicia sesión para importar proyectos' }, { status: 401 });
  }

  if (Number(request.headers.get('content-length') ?? 0) > MAX_IMPORT_JSON_BYTES) {
    return NextResponse.json({ error: 'El archivo JSON supera el límite de 2 MB' }, { status: 413 });
  }

  let parsed: ReturnType<typeof parseProjectImportPayload>;
  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_IMPORT_JSON_BYTES) {
      return NextResponse.json({ error: 'El archivo JSON supera el límite de 2 MB' }, { status: 413 });
    }
    parsed = parseProjectImportPayload(JSON.parse(rawText));
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof SyntaxError
            ? 'El archivo no contiene JSON válido. Revisa que no tenga texto extra fuera de las llaves { }.'
            : error instanceof Error
              ? error.message
              : 'No se pudo validar el archivo de proyecto',
      },
      { status: 400 },
    );
  }

  try {
    const created = await importProjectFromPayload(parsed, actor.userId);
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'No se pudo importar el proyecto' }, { status: 503 });
  }
}
