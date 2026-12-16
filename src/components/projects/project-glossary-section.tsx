'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { ProjectGlossaryTerm } from '../../features/discovery/templates.ts';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

function nextTermId(): string {
  return `term-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function ProjectGlossarySection({
  projectId,
  terms,
}: {
  readonly projectId: string;
  readonly terms: readonly ProjectGlossaryTerm[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ProjectGlossaryTerm[]>([...terms]);
  const { pending, error, errorRef, mutate } = useFormMutation();

  function openEditor() {
    setDraft(terms.length > 0 ? [...terms] : [{ id: nextTermId(), term: '', definition: '' }]);
    setOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const cleaned = draft.filter((item) => item.term.trim() || item.definition.trim());
    await mutate({
      url: `/api/projects/${projectId}/glossary`,
      method: 'PUT',
      body: { terms: cleaned },
      fallbackError: 'No se pudo guardar el glosario.',
      toastMessage: 'Glosario guardado.',
      onSuccess: () => {
        setOpen(false);
        router.refresh();
      },
    });
  }

  return (
    <section className="panel glossary-panel" id="project-glossary" aria-labelledby="glossary-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">IREB CPRE · TERMINOLOGÍA</p>
          <h2 id="glossary-heading">Glosario del proyecto</h2>
        </div>
        <div className="glossary-heading-actions">
          <span className="count-pill">{terms.length} {terms.length === 1 ? 'término' : 'términos'}</span>
          <button type="button" className="secondary-button compact-button" onClick={openEditor}>
            {terms.length > 0 ? 'Editar glosario' : 'Añadir términos'}
          </button>
        </div>
      </div>

      {terms.length > 0 ? (
        <dl className="glossary-list">
          {terms.map((item) => (
            <div key={item.id} className="glossary-entry">
              <dt>{item.term}</dt>
              <dd>{item.definition}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="muted">
          Define siglas, conceptos técnicos o términos del negocio para evitar ambigüedades entre el equipo y los interesados. Se incluye automáticamente en el PDF y Markdown.
        </p>
      )}

      <SlideDrawer open={open} title="Glosario del proyecto (IREB)" onClose={() => setOpen(false)}>
        <form className="drawer-editor-form" onSubmit={save}>
          <p className="muted">
            Agrega términos clave y su definición exacta dentro de este proyecto.
          </p>
          <div className="drawer-rows-stack">
            {draft.map((item, idx) => (
              <div key={item.id} className="glossary-edit-card">
                <div className="glossary-edit-top">
                  <input
                    type="text"
                    aria-label={`Término ${idx + 1}`}
                    placeholder="Término o sigla (ej. RTM, BIM, Consentimiento)"
                    maxLength={120}
                    value={item.term}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, term: e.target.value } : row)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="danger-link-button"
                    aria-label={`Eliminar término ${idx + 1}`}
                    onClick={() => setDraft((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    ✕
                  </button>
                </div>
                <textarea
                  rows={2}
                  aria-label={`Definición ${idx + 1}`}
                  placeholder="Definición clara y sin ambigüedades…"
                  maxLength={1000}
                  value={item.definition}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, definition: e.target.value } : row)),
                    )
                  }
                />
              </div>
            ))}
          </div>
          <FormError error={error} errorRef={errorRef} id="glossary-error" />
          <div className="drawer-actions-row">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setDraft((prev) => [...prev, { id: nextTermId(), term: '', definition: '' }])}
            >
              + Agregar término
            </button>
            <SubmitButton pending={pending} label="Guardar glosario" pendingLabel="Guardando…" />
          </div>
        </form>
      </SlideDrawer>
    </section>
  );
}
