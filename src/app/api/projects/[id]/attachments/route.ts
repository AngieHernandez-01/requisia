import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../features/auth/project-access.ts';
import {
  buildAttachmentStorageKey,
  deleteObjectFromR2,
  isR2Configured,
  uploadObjectToR2,
} from '../../../../../features/discovery/r2-storage.ts';
import { listProjectAttachments, saveProjectAttachment } from '../../../../../features/discovery/repository.ts';
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENT_BYTES,
  projectIdFromRoute,
  requirementIdFromRoute,
} from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

function sanitizeFileName(raw: string): string {
  const cleaned = raw.replace(/[\r\n"\\/:*?<>|]+/g, '_').trim();
  return cleaned.slice(0, 200) || 'archivo';
}

export async function GET(_request: Request, context: { params: Promise<{ id?: string }> }) {
  let projectId: string;
  try {
    projectId = projectIdFromRoute((await context.params).id);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'ID de proyecto no válido' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const items = await listProjectAttachments(projectId);
    return NextResponse.json(items);
  } catch {
    return NextResponse.json({ error: 'El almacenamiento de archivos no está disponible' }, { status: 503 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ id?: string }> }) {
  let projectId: string;
  let formData: FormData;
  try {
    projectId = projectIdFromRoute((await context.params).id);
    // shortcut: trusts Content-Length; chunked bodies without it are still buffered, enforce a proxy body limit if that matters.
    if (Number(request.headers.get('content-length') ?? 0) > MAX_ATTACHMENT_BYTES + 64 * 1024) {
      return NextResponse.json({ error: 'El archivo supera el límite de 5 MB' }, { status: 413 });
    }
    formData = await request.formData();
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Solicitud de carga no válida' }, { status: 400 });
  }

  const rawFile = formData.get('file');
  if (!(rawFile instanceof File)) {
    return NextResponse.json({ error: 'Selecciona un archivo para subir' }, { status: 400 });
  }
  if (rawFile.size <= 0) {
    return NextResponse.json({ error: 'El archivo está vacío' }, { status: 400 });
  }
  if (rawFile.size > MAX_ATTACHMENT_BYTES) {
    return NextResponse.json({ error: 'El archivo supera el límite de 5 MB' }, { status: 413 });
  }

  const mimeType = rawFile.type.trim().toLowerCase();
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(mimeType)) {
    return NextResponse.json(
      { error: 'Tipo de archivo no permitido. Usa PNG, JPG, WebP, GIF, PDF, CSV o TXT.' },
      { status: 400 },
    );
  }

  const fileName = sanitizeFileName(rawFile.name || 'archivo');
  const rawTitle = formData.get('title');
  const title = (typeof rawTitle === 'string' && rawTitle.trim().length > 0 ? rawTitle.trim() : fileName).slice(0, 160);
  if (title.length === 0) {
    return NextResponse.json({ error: 'El título del archivo debe tener entre 1 y 160 caracteres' }, { status: 400 });
  }

  const rawReqId = formData.get('requirementId');
  let requirementId: number | undefined;
  if (typeof rawReqId === 'string' && rawReqId.trim().length > 0) {
    try {
      requirementId = requirementIdFromRoute(rawReqId.trim());
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'ID de requisito no válido' }, { status: 400 });
    }
  }

  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const buffer = Buffer.from(await rawFile.arrayBuffer());
    let storageKey: string | null = null;
    let dataBase64 = '';

    if (isR2Configured()) {
      storageKey = buildAttachmentStorageKey(projectId, fileName);
      await uploadObjectToR2(storageKey, buffer, mimeType);
    } else {
      dataBase64 = buffer.toString('base64');
    }

    const saved = await saveProjectAttachment(projectId, {
      requirementId,
      title,
      fileName,
      mimeType,
      sizeBytes: buffer.byteLength,
      dataBase64,
      storageKey,
    });
    if (saved.result === 'missing_project') {
      if (storageKey) await deleteObjectFromR2(storageKey);
      return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    }
    if (saved.result === 'missing_requirement') {
      if (storageKey) await deleteObjectFromR2(storageKey);
      return NextResponse.json({ error: 'No se encontró el requisito en este proyecto' }, { status: 404 });
    }
    return NextResponse.json(saved.attachment, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'No se pudo guardar el archivo adjunto' }, { status: 503 });
  }
}
