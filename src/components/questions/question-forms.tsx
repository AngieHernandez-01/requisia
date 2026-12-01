'use client';

import { useRouter } from 'next/navigation';
import { useRef, type FormEvent } from 'react';
import { DisclosureSection } from '../ui/disclosure-section.tsx';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

export function QuestionForm({ projectId }: { readonly projectId: string }) {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    await mutate({
      url: `/api/projects/${projectId}/questions`,
      method: 'POST',
      body: { prompt: data.get('prompt') },
      fallbackError: 'No se pudo guardar la pregunta.',
      onSuccess: () => {
        form.reset();
        router.refresh();
      },
    });
  }

  return (
    <form className="question-form" onSubmit={submit}>
      <label htmlFor="prompt">¿Qué pregunta abierta quieres añadir?</label>
      <div className="question-row">
        <textarea
          id="prompt"
          name="prompt"
          rows={2}
          required
          maxLength={1000}
          placeholder="Escribe una pregunta"
        />
        <SubmitButton pending={pending} label="Añadir pregunta" />
      </div>
      <FormError error={error} errorRef={errorRef} id="question-error" />
    </form>
  );
}

export function QuestionResolutionForm({
  projectId,
  questionId,
}: {
  readonly projectId: string;
  readonly questionId: string;
}) {
  const router = useRouter();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const answer = new FormData(form).get('answer');

    await mutate({
      url: `/api/projects/${projectId}/questions/${questionId}/resolution`,
      method: 'POST',
      body: { answer },
      fallbackError: 'No se pudo guardar la respuesta.',
      onSuccess: () => {
        form.reset();
        if (detailsRef.current) detailsRef.current.open = false;
        router.refresh();
      },
    });
  }

  return (
    <DisclosureSection
      className="question-resolution-disclosure"
      summary="Resolver pregunta"
      detailsRef={detailsRef}
    >
      <form className="question-resolution-form" onSubmit={submit}>
        <label htmlFor={`question-answer-${questionId}`}>Registrar respuesta</label>
        <textarea id={`question-answer-${questionId}`} name="answer" rows={2} required maxLength={5000} />
        <FormError error={error} errorRef={errorRef} />
        <SubmitButton pending={pending} label="Guardar y resolver" />
      </form>
    </DisclosureSection>
  );
}
