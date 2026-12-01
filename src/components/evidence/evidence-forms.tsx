'use client';

import { useRouter } from 'next/navigation';
import { useRef, type FormEvent } from 'react';
import { DisclosureSection } from '../ui/disclosure-section.tsx';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

export function ProjectSourceForm({ projectId }: { readonly projectId: string }) {
  const router = useRouter();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    await mutate({
      url: `/api/projects/${projectId}/sources`,
      method: 'POST',
      body: { title: data.get('title'), url: data.get('url') },
      fallbackError: 'No se pudo guardar la fuente.',
      onSuccess: () => {
        form.reset();
        if (detailsRef.current) detailsRef.current.open = false;
        router.refresh();
      },
    });
  }

  return (
    <DisclosureSection
      className="source-disclosure"
      summary="Añadir fuente"
      detailsRef={detailsRef}
    >
      <form className="source-form" onSubmit={submit}>
        <label htmlFor="source-title">Título</label>
        <input
          id="source-title"
          name="title"
          required
          maxLength={160}
          placeholder="Ej. Guía de investigación"
        />
        <label htmlFor="source-url">URL HTTP o HTTPS</label>
        <input
          id="source-url"
          name="url"
          type="url"
          required
          maxLength={2048}
          placeholder="https://ejemplo.org/guia"
        />
        <p className="field-hint">No incluyas contraseñas ni datos secretos en el enlace.</p>
        <FormError error={error} errorRef={errorRef} />
        <SubmitButton pending={pending} label="Guardar fuente" />
      </form>
    </DisclosureSection>
  );
}

export function ProjectNoteForm({
  projectId,
  sources,
  questions,
}: {
  readonly projectId: string;
  readonly sources: readonly { id: string; title: string; url: string }[];
  readonly questions: readonly { id: string; prompt: string; status: 'open' | 'resolved'; answer?: string }[];
}) {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const sourceId = String(data.get('sourceId') ?? '');
    const questionId = String(data.get('questionId') ?? '');

    await mutate({
      url: `/api/projects/${projectId}/notes`,
      method: 'POST',
      body: {
        body: data.get('body'),
        ...(sourceId ? { sourceId } : {}),
        ...(questionId ? { questionId } : {}),
      },
      fallbackError: 'No se pudo guardar la nota.',
      onSuccess: () => {
        form.reset();
        router.refresh();
      },
    });
  }

  return (
    <form className="note-form" onSubmit={submit}>
      <label htmlFor="note-body">Escribe una nota</label>
      <textarea
        id="note-body"
        name="body"
        rows={3}
        required
        maxLength={5000}
        placeholder="Registra lo que observaste, sin completar respuestas pendientes."
      />
      <label htmlFor="note-source">Fuente relacionada <span>Opcional</span></label>
      <select id="note-source" name="sourceId" defaultValue="">
        <option value="">Sin fuente</option>
        {sources.map((source) => (
          <option key={source.id} value={source.id}>{source.title}</option>
        ))}
      </select>
      <label htmlFor="note-question">Pregunta relacionada <span>Opcional</span></label>
      <select id="note-question" name="questionId" defaultValue="">
        <option value="">Sin pregunta</option>
        {questions.map((question) => (
          <option key={question.id} value={question.id}>
            {question.prompt} · {question.status === 'open' ? 'abierta' : 'resuelta'}
          </option>
        ))}
      </select>
      <p className="field-hint">
        La nota puede guardarse sin vínculos. También puedes conservar el vínculo con una pregunta resuelta.
      </p>
      <FormError error={error} errorRef={errorRef} />
      <SubmitButton pending={pending} label="Guardar nota" />
    </form>
  );
}
