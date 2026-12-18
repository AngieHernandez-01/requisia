'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  DEFAULT_TEMPLATE_CONFIG,
  DOMAIN_PRESETS,
  EXPORT_STANDARD_OPTIONS,
  getDomainPreset,
  getPrioritizationMeta,
  METHODOLOGY_OPTIONS,
  WRITING_SYNTAX_OPTIONS,
  type ProjectDomain,
  type ProjectTemplateConfig,
} from '../../features/discovery/templates.ts';
import { DisclosureSection } from '../ui/disclosure-section.tsx';
import { FormError, FormSuccess, SubmitButton } from '../ui/form-feedback.tsx';
import { PencilIcon } from '../ui/icons.tsx';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';
import { ProjectTemplateFields } from './project-template-fields.tsx';

function parseAffectedPeople(raw: FormDataEntryValue | null): string[] {
  return String(raw ?? '')
    .split('\n')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function ProjectForm() {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();
  const [template, setTemplate] = useState<ProjectTemplateConfig>(DEFAULT_TEMPLATE_CONFIG);
  const [includeStarterQuestions, setIncludeStarterQuestions] = useState(false);

  const preset = getDomainPreset(template.domain);
  const methodologyLabel = METHODOLOGY_OPTIONS.find((m) => m.id === template.methodology)?.label ?? template.methodology;
  const standardLabel = EXPORT_STANDARD_OPTIONS.find((s) => s.id === template.exportStandard)?.short ?? template.exportStandard;
  const priorityMeta = getPrioritizationMeta(template.prioritizationMethod);
  const syntaxLabel = WRITING_SYNTAX_OPTIONS.find((s) => s.id === template.writingSyntax)?.label ?? template.writingSyntax;
  const activeToolsList = [
    template.enabledTools.attachments && 'Planos y archivos',
    template.enabledTools.measurements && 'Medidas',
    template.enabledTools.checklist && 'Checklists',
    template.enabledTools.customTables && 'Tablas',
    template.enabledTools.nfrIso25010 && 'ISO 25010:2023',
    template.enabledTools.glossary && 'Glosario IREB',
    template.enabledTools.assumptionsConstraints && 'Supuestos / Restricciones',
  ].filter(Boolean) as string[];

  function handleDomainQuickSelect(nextDomain: ProjectDomain) {
    const nextPreset = getDomainPreset(nextDomain);
    setTemplate({
      domain: nextDomain,
      methodology: nextPreset.defaultMethodology,
      exportStandard: nextPreset.defaultExportStandard,
      prioritizationMethod: nextPreset.defaultPrioritization,
      customPrioritization: null,
      writingSyntax: nextPreset.defaultSyntax,
      enabledTools: nextPreset.defaultTools,
    });
  }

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
        domain: template.domain,
        methodology: template.methodology,
        exportStandard: template.exportStandard,
        prioritizationMethod: template.prioritizationMethod,
        ...(template.prioritizationMethod === 'custom' && template.customPrioritization
          ? { customPrioritization: template.customPrioritization }
          : {}),
        writingSyntax: template.writingSyntax,
        enabledTools: template.enabledTools,
        ...(includeStarterQuestions ? { includeStarterQuestions: true } : {}),
      },
      fallbackError: 'No se pudo guardar el proyecto.',
      keepPendingOnSuccess: true,
      onSuccess: (result) => {
        if (result?.id) router.push(`/projects/${result.id}`);
      },
    });
  }

  return (
    <div className="new-project-layout">
      <form className="form-card" onSubmit={submit}>
        <label htmlFor="project-name">Nombre del proyecto</label>
        <input
          id="project-name"
          name="name"
          required
          maxLength={120}
          placeholder={preset.namePlaceholder}
        />
        <label htmlFor="project-domain">Tipo o ámbito del proyecto</label>
        <select
          id="project-domain"
          name="domain"
          value={template.domain}
          onChange={(e) => handleDomainQuickSelect(e.target.value as ProjectDomain)}
        >
          {DOMAIN_PRESETS.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
        <FormError error={error} errorRef={errorRef} id="project-error" />
        <SubmitButton pending={pending} label="Crear proyecto" pendingLabel="Creando…" />

        <DisclosureSection
          className="template-disclosure"
          summary="Personalizar plantilla, metodología, priorización y preguntas guía"
          badge="Asistente"
        >
          <ProjectTemplateFields
            value={template}
            onChange={setTemplate}
            showDomainSelect={false}
            showStarterQuestionsOption
            includeStarterQuestions={includeStarterQuestions}
            onIncludeStarterQuestionsChange={setIncludeStarterQuestions}
          />
        </DisclosureSection>

        <DisclosureSection
          className="context-disclosure"
          summary="Añadir contexto"
          badge="Opcional"
          dataContextDetails
        >
          <div className="context-fields">
            <label htmlFor="project-problem">¿Qué problema quieres comprender?</label>
            <textarea
              id="project-problem"
              name="problem"
              rows={2}
              maxLength={2000}
              placeholder={preset.problemPlaceholder}
            />
            <label htmlFor="affected-people">¿A quién afecta?</label>
            <textarea
              id="affected-people"
              name="affectedPeople"
              rows={2}
              maxLength={2400}
              placeholder={preset.peoplePlaceholder}
            />
            <p className="field-hint">Puedes incluir hasta 20 grupos, uno por línea.</p>
          </div>
        </DisclosureSection>
      </form>

      <aside className="template-preview-card" aria-label="Vista previa de la plantilla seleccionada">
        <p className="eyebrow">VISTA PREVIA DE TU PLANTILLA</p>
        <h2>{preset.label}</h2>
        <p className="muted">{preset.summary}</p>
        <dl className="template-preview-list">
          <div>
            <dt>Metodología</dt>
            <dd>{methodologyLabel}</dd>
          </div>
          <div>
            <dt>Estándar de entrega</dt>
            <dd>{standardLabel}</dd>
          </div>
          <div>
            <dt>Priorización</dt>
            <dd>
              {template.prioritizationMethod === 'custom' && template.customPrioritization?.name
                ? template.customPrioritization.name
                : priorityMeta.shortLabel}
            </dd>
          </div>
          <div>
            <dt>Asistente de redacción</dt>
            <dd>{syntaxLabel}</dd>
          </div>
          <div>
            <dt>Preguntas guía iniciales</dt>
            <dd>
              {includeStarterQuestions
                ? `Sí · ${preset.starterQuestions.length} preguntas abiertas de arranque`
                : 'No · empezar en blanco'}
            </dd>
          </div>
        </dl>
        <div className="template-preview-tools">
          <span className="preview-tools-label">Bloques activos ({activeToolsList.length})</span>
          <div className="preview-tools-chips">
            {activeToolsList.map((tool) => (
              <span key={tool} className="meta-pill">{tool}</span>
            ))}
          </div>
        </div>
      </aside>
    </div>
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
