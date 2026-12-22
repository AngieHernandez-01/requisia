import { NextResponse } from 'next/server.js';
import { denyProjectAccess } from '../../../../../../features/auth/project-access.ts';
import { downloadObjectFromR2 } from '../../../../../../features/discovery/r2-storage.ts';
import { deleteProjectAttachment, readProjectAttachmentBinary } from '../../../../../../features/discovery/repository.ts';
import { attachmentIdFromRoute, isImageMimeType, projectIdFromRoute } from '../../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

function safeDispositionFileName(name: string): string {
  return name.replace(/["\\\r\n]/g, '_') || 'archivo';
}

export async function GET(_request: Request, context: { params: Promise<{ id?: string; attachmentId?: string }> }) {
  let projectId: string;
  let attachmentId: string;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    attachmentId = attachmentIdFromRoute(params.attachmentId);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'ID no válido' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const row = await readProjectAttachmentBinary(projectId, attachmentId);
    if (!row) {
      return NextResponse.json({ error: 'No se encontró el archivo adjunto' }, { status: 404 });
    }
    const buffer = row.storageKey
      ? await downloadObjectFromR2(row.storageKey)
      : Buffer.from(row.dataBase64, 'base64');
    if (!buffer) {
      return NextResponse.json({ error: 'No se encontró el archivo en el almacenamiento' }, { status: 404 });
    }
    const disposition = isImageMimeType(row.mimeType) || row.mimeType === 'application/pdf' ? 'inline' : 'attachment';
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'content-type': row.mimeType,
        'content-length': String(buffer.byteLength),
        'content-disposition': `${disposition}; filename="${safeDispositionFileName(row.fileName)}"`,
        'x-content-type-options': 'nosniff',
        'cache-control': 'private, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'No se pudo leer el archivo adjunto' }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id?: string; attachmentId?: string }> }) {
  let projectId: string;
  let attachmentId: string;
  try {
    const params = await context.params;
    projectId = projectIdFromRoute(params.id);
    attachmentId = attachmentIdFromRoute(params.attachmentId);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'ID no válido' }, { status: 400 });
  }
  const denied = await denyProjectAccess(projectId);
  if (denied) return denied;
  try {
    const deleted = await deleteProjectAttachment(projectId, attachmentId);
    return deleted
      ? new NextResponse(null, { status: 204 })
      : NextResponse.json({ error: 'No se encontró el archivo adjunto' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'No se pudo eliminar el archivo adjunto' }, { status: 503 });
  }
}
