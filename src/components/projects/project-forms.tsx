'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { DisclosureSection } from '../ui/disclosure-section.tsx';
import { FormError, FormSuccess, SubmitButton } from '../ui/form-feedback.tsx';
import { PencilIcon } from '../ui/icons.tsx';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

function parseAffectedPeople(raw: FormDataEntryValue | null): string[] {
  return String(raw ?? '')
    .split('\n')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function ProjectForm() {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const affectedPeople = parseAffectedPeople(data.get('affectedPeople'));

    await mutate<{ id: string }>({
      url: '/api/projects',
      method: 'POST',
      body: {
        name: data.get('name'),
        problem: data.get('problem'),
        ...(affectedPeople.length ? { affectedPeople } : {}),
      },
      fallbackError: 'No se pudo guardar el proyecto.',
      keepPendingOnSuccess: true,
      onSuccess: (result) => {
        if (result?.id) router.push(`/projects/${result.id}`);
      },
    });
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <label htmlFor="project-name">Nombre del proyecto</label>
      <input
        id="project-name"
        name="name"
        required
        maxLength={120}
        placeholder="Ej. Préstamo de equipos"
      />
      <FormError error={error} errorRef={errorRef} id="project-error" />
      <SubmitButton pending={pending} label="Crear proyecto" pendingLabel="Creando…" />
      <DisclosureSection
        className="context-disclosure"
        summary="Añadir contexto"
        badge="Opcional"
        dataContextDetails
      >
        <div className="context-fields">
          <label htmlFor="project-problem">¿Qué problema quieres comprender?</label>
          <textarea id="project-problem" name="problem" rows={2} maxLength={2000} />
          <label htmlFor="affected-people">¿A quién afecta?</label>
          <textarea
            id="affected-people"
            name="affectedPeople"
            rows={2}
            maxLength={2400}
            placeholder="Ej. Estudiantes y docentes"
          />
          <p className="field-hint">Puedes incluir hasta 20 grupos, uno por línea.</p>
        </div>
      </DisclosureSection>
    </form>
  );
}

export function ProjectContextForm({
  projectId,
  problem,
  affectedPeople,
  assumptions,
  constraints,
}: {
  readonly projectId: string;
  readonly problem: string | null;
  readonly affectedPeople: readonly string[] | null;
  readonly assumptions?: readonly string[] | null;
  readonly constraints?: readonly string[] | null;
}) {
  const router = useRouter();
  const { pending, error, success, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextProblem = String(data.get('problem') ?? '').trim();
    const nextPeople = parseAffectedPeople(data.get('affectedPeople'));
    const nextAssumptions = parseAffectedPeople(data.get('assumptions'));
    const nextConstraints = parseAffectedPeople(data.get('constraints'));

    await mutate({
      url: `/api/projects/${projectId}`,
      method: 'PATCH',
      body: {
        problem: nextProblem || null,
        affectedPeople: nextPeople.length ? nextPeople : null,
        assumptions: nextAssumptions.length ? nextAssumptions : null,
        constraints: nextConstraints.length ? nextConstraints : null,
      },
      fallbackError: 'No se pudo actualizar el contexto.',
      successMessage: 'Contexto guardado.',
      onSuccess: () => router.refresh(),
    });
  }

  return (
    <DisclosureSection className="context-edit-disclosure" summary="Editar contexto">
      <form className="context-edit-form" onSubmit={submit}>
        <label htmlFor={`context-problem-${projectId}`}>¿Qué problema quieres comprender?</label>
        <textarea
          id={`context-problem-${projectId}`}
          name="problem"
          rows={3}
          maxLength={2000}
          defaultValue={problem ?? ''}
        />
        <label htmlFor={`context-people-${projectId}`}>¿A quién afecta?</label>
        <textarea
          id={`context-people-${projectId}`}
          name="affectedPeople"
          rows={3}
          maxLength={2419}
          defaultValue={affectedPeople?.join('\n') ?? ''}
          placeholder="Ej. Estudiantes y docentes"
        />
        <label htmlFor={`context-assumptions-${projectId}`}>Supuestos <span>Opcional · ISO 29148</span></label>
        <textarea
          id={`context-assumptions-${projectId}`}
          name="assumptions"
          rows={2}
          maxLength={4800}
          defaultValue={assumptions?.join('\n') ?? ''}
          placeholder="Ej. El estudiante ya tiene correo institucional activo (uno por línea)"
        />
        <label htmlFor={`context-constraints-${projectId}`}>Restricciones <span>Opcional · ISO 29148</span></label>
        <textarea
          id={`context-constraints-${projectId}`}
          name="constraints"
          rows={2}
          maxLength={4800}
          defaultValue={constraints?.join('\n') ?? ''}
          placeholder="Ej. Debe cumplir la política de préstamo del laboratorio (una por línea)"
        />
        <p className="field-hint">
          Todos los campos son opcionales. Para quitar un dato, deja vacío su campo. Puedes incluir hasta 20 entradas por lista, una por línea.
        </p>
        <FormError error={error} errorRef={errorRef} />
        <FormSuccess message={success} />
        <SubmitButton pending={pending} label="Guardar contexto" />
      </form>
    </DisclosureSection>
  );
}

export function ProjectRenameForm({
  projectId,
  name,
}: {
  readonly projectId: string;
  readonly name: string;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextName = new FormData(event.currentTarget).get('name');
    await mutate({
      url: `/api/projects/${projectId}/name`,
      method: 'PUT',
      body: { name: nextName },
      fallbackError: 'No se pudo renombrar el proyecto.',
      toastMessage: 'Nombre del proyecto actualizado.',
      onSuccess: () => {
        setIsOpen(false);
        router.refresh();
      },
    });
  }

  return (
    <>
      <button type="button" className="secondary-button compact-button project-rename-trigger" onClick={() => setIsOpen(true)}>
        <PencilIcon size={14} />
        <span>Renombrar proyecto</span>
      </button>
      <SlideDrawer open={isOpen} title="Renombrar proyecto" onClose={() => setIsOpen(false)}>
        <form className="context-edit-form" onSubmit={submit}>
          <label htmlFor={`project-rename-${projectId}`}>Nombre del proyecto</label>
          <input
            id={`project-rename-${projectId}`}
            name="name"
            required
            maxLength={120}
            defaultValue={name}
          />
          <FormError error={error} errorRef={errorRef} />
          <SubmitButton pending={pending} label="Guardar nombre" />
        </form>
      </SlideDrawer>
    </>
  );
}
