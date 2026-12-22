'use client';

import { useRouter } from 'next/navigation';
import { type ChangeEvent, useRef, useState } from 'react';
import { DownloadIcon } from '../ui/icons.tsx';
import { showToast } from '../ui/toast.tsx';

export function ProjectImportCard() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError('');
    setImporting(true);
    try {
      const text = await file.text();
      const response = await fetch('/api/projects/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: text,
      });
      const payload = (await response.json().catch(() => null)) as
        | { id?: string; name?: string; error?: string }
        | null;

      if (!response.ok || !payload?.id) {
        setError(payload?.error || 'No se pudo importar el archivo JSON.');
        return;
      }

      showToast(`Proyecto «${payload.name || 'importado'}» creado desde JSON.`);
      router.push(`/projects/${payload.id}`);
      router.refresh();
    } catch {
      setError('No se pudo leer o enviar el archivo JSON.');
    } finally {
      setImporting(false);
    }
  }

  return (
    <section className="import-project-card" aria-labelledby="import-project-heading">
      <div className="import-project-copy">
        <p className="eyebrow">IMPORTAR CON IA O RESPALDO</p>
        <h2 id="import-project-heading">¿Ya tienes un proyecto avanzado?</h2>
        <p className="field-hint">
          Descarga la plantilla JSON, pídele a tu IA (ChatGPT, Gemini o Claude) que la llene con los datos de tu proyecto y súbela aquí para crearlo automáticamente.
        </p>
      </div>

      <div className="import-project-actions">
        <a
          href="/api/projects/template"
          download="requisia-plantilla-ia.json"
          className="secondary-button compact-button"
        >
          <DownloadIcon size={14} />
          <span>Descargar plantilla (.json)</span>
        </a>

        <button
          type="button"
          className="secondary-button compact-button"
          disabled={importing}
          onClick={() => fileInputRef.current?.click()}
        >
          <span>{importing ? 'Importando…' : 'Subir proyecto (.json)'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          aria-label="Seleccionar archivo JSON de proyecto"
          onChange={handleFileSelected}
        />
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
