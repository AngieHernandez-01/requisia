'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { isImageMimeType } from '../../features/discovery/web.ts';
import type { AttachmentSummary } from '../requirements/requirement-blocks-editor.tsx';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { showToast } from '../ui/toast.tsx';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ProjectAttachmentsPanel({
  projectId,
  attachments,
}: {
  readonly projectId: string;
  readonly attachments: readonly AttachmentSummary[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const images = attachments.filter((att) => isImageMimeType(att.mimeType));
  const files = attachments.filter((att) => !isImageMimeType(att.mimeType));

  async function handleUpload(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError('Selecciona un archivo (imagen, plano, PDF, CSV o TXT) antes de subir.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title.trim()) formData.append('title', title.trim());

      const response = await fetch(`/api/projects/${projectId}/attachments`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'No se pudo subir el archivo.');
        return;
      }
      setTitle('');
      setFile(null);
      showToast('Archivo general adjuntado al proyecto.');
      router.refresh();
    } catch {
      setError('Error de red al subir el archivo.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(attachmentId: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/attachments/${attachmentId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        setError('No se pudo eliminar el archivo.');
        return;
      }
      showToast('Archivo eliminado.');
      router.refresh();
    } catch {
      setError('Error de red al eliminar el archivo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel glossary-panel" id="project-attachments" aria-labelledby="attachments-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">ANEXOS DEL PROYECTO</p>
          <h2 id="attachments-heading">Planos y archivos generales</h2>
        </div>
        <div className="glossary-heading-actions">
          <span className="count-pill">{attachments.length} {attachments.length === 1 ? 'archivo' : 'archivos'}</span>
          <button type="button" className="secondary-button compact-button" onClick={() => { setError(''); setOpen(true); }}>
            {attachments.length > 0 ? 'Gestionar archivos' : 'Subir plano o archivo'}
          </button>
        </div>
      </div>

      {attachments.length === 0 ? (
        <p className="muted">
          Adjunta planos generales, bocetos, normativas PDF o archivos base del proyecto (PNG, JPG, WebP, GIF, PDF, CSV, TXT · máx. 5 MB). Se incluyen en el anexo del PDF exportado.
        </p>
      ) : (
        <div className="rich-blocks-section">
          {images.length > 0 && (
            <div className="attachment-gallery">
              {images.map((img) => (
                <figure key={img.id} className="attachment-thumb">
                  <a href={`/api/projects/${projectId}/attachments/${img.id}`} target="_blank" rel="noreferrer">
                    <img src={`/api/projects/${projectId}/attachments/${img.id}`} alt={img.title} loading="lazy" />
                  </a>
                  <figcaption>
                    <span className="attachment-caption-title">{img.title}</span>
                    <span className="muted">{formatBytes(img.sizeBytes)}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          {files.length > 0 && (
            <ul className="attachment-file-list">
              {files.map((item) => (
                <li key={item.id}>
                  <a href={`/api/projects/${projectId}/attachments/${item.id}`} target="_blank" rel="noreferrer" className="attachment-file-pill">
                    <span>{item.title}</span>
                    <span className="muted">({item.fileName} · {formatBytes(item.sizeBytes)})</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <SlideDrawer open={open} title="Planos y archivos del proyecto" onClose={() => setOpen(false)}>
        <div className="drawer-section">
          <p className="muted">
            Los archivos generales aparecen en el <strong>Anexo de planos y archivos adjuntos</strong> del PDF y Markdown.
          </p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <form className="drawer-editor-form" onSubmit={handleUpload}>
            <label>
              <span>Título o descripción (opcional)</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Plano arquitectónico general o Normativa PDF"
                maxLength={160}
              />
            </label>
            <label>
              <span>Archivo (máx. 5 MB)</span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.csv,.txt"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <button type="submit" className="primary-button" disabled={busy}>
              {busy ? 'Subiendo…' : 'Subir archivo'}
            </button>
          </form>

          {attachments.length > 0 && (
            <ul className="drawer-attachment-list">
              {attachments.map((att) => (
                <li key={att.id} className="drawer-attachment-row">
                  <div>
                    <strong>{att.title}</strong>
                    <span className="muted"> · {att.fileName} ({formatBytes(att.sizeBytes)})</span>
                  </div>
                  <button
                    type="button"
                    className="danger-link-button"
                    disabled={busy}
                    onClick={() => handleDelete(att.id)}
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SlideDrawer>
    </section>
  );
}
