'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ListChecksIcon } from '../ui/icons.tsx';
import { showToast } from '../ui/toast.tsx';

export function ConvertToRequirementButton({
  projectId,
  statement,
  sourceId,
  questionId,
  originLabel,
}: {
  readonly projectId: string;
  readonly statement: string;
  readonly sourceId?: string | null;
  readonly questionId?: string | null;
  readonly originLabel: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<{ id: number; code: string } | null>(null);
  const [error, setError] = useState('');

  async function handleConvert() {
    const trimmed = statement.trim();
    if (!trimmed) return;
    setPending(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/requirements`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          statement: trimmed.slice(0, 5000),
          kind: 'functional',
          ...(sourceId ? { sourceId } : {}),
        }),
      });
      const data = (await response.json()) as { id?: number; codeNumber?: number; error?: string };
      if (!response.ok || typeof data.id !== 'number') {
        setError(data.error ?? 'No se pudo crear el requisito.');
        return;
      }

      if (questionId) {
        await fetch(`/api/projects/${projectId}/requirements/${data.id}/questions`, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ questionIds: [questionId] }),
        });
      }

      const code = `REQ-${String(data.codeNumber ?? data.id).padStart(3, '0')}`;
      setCreated({ id: data.id, code });
      showToast(`${code} creado desde ${originLabel}.`, 'success');
      router.refresh();
    } catch {
      setError('No se pudo conectar con el servidor.');
    } finally {
      setPending(false);
    }
  }

  if (created) {
    return (
      <Link
        href={`/projects/${projectId}/requirements#requirement-${created.id}`}
        className="secondary-button compact-button convert-req-done"
      >
        <ListChecksIcon size={14} />
        <span>Ver {created.code}</span>
      </Link>
    );
  }

  return (
    <span className="inline-item-action">
      <button
        type="button"
        className="secondary-button compact-button"
        onClick={handleConvert}
        disabled={pending}
        title={`Crear un requisito a partir de ${originLabel}`}
      >
        <ListChecksIcon size={14} />
        <span>{pending ? 'Creando…' : 'Convertir en requisito'}</span>
      </button>
      {error && <span className="form-error" role="alert">{error}</span>}
    </span>
  );
}
