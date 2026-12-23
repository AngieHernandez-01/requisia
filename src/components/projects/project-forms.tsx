'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  DOMAIN_PRESETS,
  EXPORT_STANDARD_OPTIONS,
  getDomainPreset,
  getPrioritizationMeta,
  METHODOLOGY_OPTIONS,
  presetTemplateConfig,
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

const WIZARD_STEPS = [
  { id: 0, short: 'Básico', title: 'Nombre y ámbito' },
  { id: 1, short: 'Plantilla', title: 'Metodología y estándar' },
  { id: 2, short: 'Contexto', title: 'Contexto inicial' },
] as const;

export function ProjectForm() {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const [affectedPeopleText, setAffectedPeopleText] = useState('');
  // Starts with the first domain's own preset so the preview matches the selected domain.
  const [template, setTemplate] = useState<ProjectTemplateConfig>(() => presetTemplateConfig(DOMAIN_PRESETS[0]!.id));
  const [includeStarterQuestions, setIncludeStarterQuestions] = useState(false);

  const preset = getDomainPreset(template.domain);
  const methodologyLabel = template.methodology === 'none'
    ? 'Sin metodología'
    : METHODOLOGY_OPTIONS.find((m) => m.id === template.methodology)?.label.split(' (')[0] ?? template.methodology;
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
    setTemplate(presetTemplateConfig(nextDomain));
  }

  function goToStep(next: 0 | 1 | 2) {
    if (next === step) return;
    setDirection(next > step ? 'forward' : 'back');
    setStep(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      goToStep(0);
      return;
    }
    const affectedPeople = parseAffectedPeople(affectedPeopleText);

    await mutate<{ id: string }>({
      url: '/api/projects',
      method: 'POST',
      body: {
        name: trimmedName,
        problem: problem.trim() || undefined,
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

  const priorityDisplay =
    template.prioritizationMethod === 'custom' && template.customPrioritization?.name
      ? template.customPrioritization.name
      : priorityMeta.shortLabel;

  return (
    <div className="new-project-layout">
      <form className="form-card wizard-card" onSubmit={submit}>
        <nav className="wizard-stepper" aria-label="Pasos para crear proyecto">
          {WIZARD_STEPS.map((item) => {
            const isCurrent = step === item.id;
            const isDone = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`wizard-step-pill${isCurrent ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => goToStep(item.id)}
              >
                <span className="wizard-step-num" aria-hidden="true">{isDone ? '✓' : item.id + 1}</span>
                <span>{item.short}</span>
              </button>
            );
          })}
        </nav>

        <div key={step} className={`wizard-slide wizard-slide-${direction}`}>
          {step === 0 && (
            <div className="wizard-step-body">
              <div className="wizard-field">
                <label htmlFor="project-name">Nombre del proyecto</label>
                <input
                  id="project-name"
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={120}
                  placeholder={preset.namePlaceholder}
                />
              </div>

              <div className="wizard-field">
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
              </div>

              <div className="wizard-preset-chip">
                <span>Plantilla sugerida:</span>
                <strong>{methodologyLabel} · {standardLabel} · {priorityDisplay}</strong>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="wizard-step-body">
              <div className="wizard-step-header">
                <h2>2. Plantilla y metodología</h2>
                <p className="field-hint">Ajusta el estándar, el método de priorización y los bloques que usarás.</p>
              </div>

              <ProjectTemplateFields
                value={template}
                onChange={setTemplate}
                showDomainSelect={false}
                showStarterQuestionsOption
                includeStarterQuestions={includeStarterQuestions}
                onIncludeStarterQuestionsChange={setIncludeStarterQuestions}
              />
            </div>
          )}

          {step === 2 && (
            <div className="wizard-step-body">
              <div className="wizard-step-header">
                <h2>3. Contexto inicial (opcional)</h2>
                <p className="field-hint">Si ya conoces el problema o a quién afecta, regístralo aquí. También puedes editarlo después.</p>
              </div>

              <div className="wizard-field">
                <label htmlFor="project-problem">¿Qué problema quieres comprender?</label>
                <textarea
                  id="project-problem"
                  name="problem"
                  value={problem}
                  onChange={(e) => setProblem(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder={preset.problemPlaceholder}
                />
              </div>

              <div className="wizard-field">
                <label htmlFor="affected-people">¿A quién afecta?</label>
                <textarea
                  id="affected-people"
                  name="affectedPeople"
                  value={affectedPeopleText}
                  onChange={(e) => setAffectedPeopleText(e.target.value)}
                  rows={3}
                  maxLength={2400}
                  placeholder={preset.peoplePlaceholder}
                />
                <p className="field-hint">Hasta 20 grupos, uno por línea. Se guardan como personas e interesados (stakeholders) del proyecto.</p>
              </div>

              <div className="wizard-summary-box">
                <div><span>Proyecto</span><strong>{name.trim() || 'Sin nombre aún'}</strong></div>
                <div><span>Configuración</span><strong>{methodologyLabel} · {standardLabel} · {priorityDisplay}</strong></div>
              </div>
            </div>
          )}
        </div>

        <FormError error={error} errorRef={errorRef} id="project-error" />

        <div className={`wizard-footer${step === 0 ? ' is-single' : ''}`}>
          {step > 0 && (
            <button
              type="button"
              className="secondary-button wizard-nav-btn"
              onClick={() => goToStep((step - 1) as 0 | 1)}
            >
              Atrás
            </button>
          )}

          {step < 2 ? (
            <button
              type="button"
              className="primary-button wizard-nav-btn"
              onClick={() => {
                if (step === 0 && !name.trim()) {
                  document.getElementById('project-name')?.focus();
                  return;
                }
                goToStep((step + 1) as 1 | 2);
              }}
            >
              Siguiente
            </button>
          ) : (
            <SubmitButton pending={pending} label="Crear proyecto" pendingLabel="Creando…" />
          )}
        </div>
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
            <dd>{priorityDisplay}</dd>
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
  assumptions,
  constraints,
  tags,
  showAssumptionsConstraints = true,
}: {
  readonly projectId: string;
  readonly showAssumptionsConstraints?: boolean;
  readonly problem: string | null;
  readonly assumptions?: readonly string[] | null;
  readonly constraints?: readonly string[] | null;
  readonly tags?: readonly string[] | null;
}) {
  const router = useRouter();
  const { pending, error, success, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextProblem = String(data.get('problem') ?? '').trim();
    const nextAssumptions = parseAffectedPeople(data.get('assumptions'));
    const nextConstraints = parseAffectedPeople(data.get('constraints'));
    const nextTags = String(data.get('tags') ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    await mutate({
      url: `/api/projects/${projectId}`,
      method: 'PATCH',
      body: {
        problem: nextProblem || null,
        tags: nextTags.length ? nextTags : null,
        // Hidden fields are omitted (not nulled) so a disabled tool never erases saved data.
        ...(showAssumptionsConstraints
          ? {
              assumptions: nextAssumptions.length ? nextAssumptions : null,
              constraints: nextConstraints.length ? nextConstraints : null,
            }
          : {}),
      },
      fallbackError: 'No se pudo actualizar el contexto.',
      successMessage: 'Contexto guardado.',
      onSuccess: () => router.refresh(),
    });
  }

  return (
    <DisclosureSection className="context-edit-disclosure" summary="Editar contexto y etiquetas">
      <form className="context-edit-form" onSubmit={submit}>
        <label htmlFor={`context-problem-${projectId}`}>¿Qué problema quieres comprender?</label>
        <textarea
          id={`context-problem-${projectId}`}
          name="problem"
          rows={3}
          maxLength={2000}
          defaultValue={problem ?? ''}
        />
        <label htmlFor={`context-tags-${projectId}`}>Etiquetas <span>Opcional · separadas por comas</span></label>
        <input
          id={`context-tags-${projectId}`}
          name="tags"
          maxLength={400}
          defaultValue={tags?.join(', ') ?? ''}
          placeholder="Ej. Blender, Cliente, 2026"
        />
        {showAssumptionsConstraints && (
          <>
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
          </>
        )}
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

export function ProjectArchiveButton({
  projectId,
  archived,
}: {
  readonly projectId: string;
  readonly archived: boolean;
}) {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function toggle() {
    await mutate({
      url: `/api/projects/${projectId}`,
      method: 'PATCH',
      body: { archived: !archived },
      fallbackError: archived ? 'No se pudo restaurar el proyecto.' : 'No se pudo archivar el proyecto.',
      toastMessage: archived ? 'Proyecto restaurado a activos.' : 'Proyecto archivado.',
      onSuccess: () => router.refresh(),
    });
  }

  return (
    <div className="inline-item-action">
      <button type="button" className="secondary-button compact-button" onClick={toggle} disabled={pending}>
        {pending ? 'Guardando…' : archived ? 'Restaurar proyecto' : 'Archivar proyecto'}
      </button>
      <FormError error={error} errorRef={errorRef} />
    </div>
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
