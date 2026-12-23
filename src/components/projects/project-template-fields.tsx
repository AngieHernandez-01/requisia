'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { DisclosureSection } from '../ui/disclosure-section.tsx';
import {
  DOMAIN_PRESETS,
  EXPORT_STANDARD_OPTIONS,
  getDomainPreset,
  getPrioritizationMeta,
  METHODOLOGY_OPTIONS,
  PRIORITIZATION_METHODS,
  WRITING_SYNTAX_OPTIONS,
  type PrioritizationMethod,
  type ProjectCustomPrioritization,
  type ProjectDomain,
  type ProjectEnabledTools,
  type ProjectExportStandard,
  type ProjectMethodology,
  type ProjectTemplateConfig,
  type WritingSyntax,
} from '../../features/discovery/templates.ts';
import { getMethodologyProfile, readinessSummary } from '../../features/discovery/methodology.ts';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

const TOOL_TOGGLES: readonly {
  key: keyof ProjectEnabledTools;
  label: string;
  description: string;
}[] = [
  { key: 'attachments', label: 'Planos y archivos', description: 'Imágenes, diagramas o PDFs' },
  { key: 'measurements', label: 'Medidas y cifras', description: 'Dimensiones, tiempos o límites' },
  { key: 'checklist', label: 'Checklists', description: 'Listas de verificación por requisito' },
  { key: 'customTables', label: 'Tablas personalizadas', description: 'Cuadros técnicos editables' },
  { key: 'nfrIso25010', label: 'Calidad ISO 25010', description: 'Categorías no funcionales (NFR)' },
  { key: 'glossary', label: 'Glosario', description: 'Definiciones clave del proyecto' },
  { key: 'assumptionsConstraints', label: 'Supuestos y restricciones', description: 'Límites y condiciones base' },
];

export function ProjectTemplateFields({
  value,
  onChange,
  showStarterQuestionsOption = false,
  includeStarterQuestions = false,
  onIncludeStarterQuestionsChange,
  showDomainSelect = true,
}: {
  readonly value: ProjectTemplateConfig;
  readonly onChange: (next: ProjectTemplateConfig) => void;
  readonly showStarterQuestionsOption?: boolean;
  readonly includeStarterQuestions?: boolean;
  readonly onIncludeStarterQuestionsChange?: (next: boolean) => void;
  readonly showDomainSelect?: boolean;
}) {
  const domainPreset = getDomainPreset(value.domain);
  const priorityMeta = getPrioritizationMeta(value.prioritizationMethod);
  const methodologyProfile = getMethodologyProfile(value.methodology);
  const methodologyOption = METHODOLOGY_OPTIONS.find((opt) => opt.id === value.methodology);
  const standardOption = EXPORT_STANDARD_OPTIONS.find((opt) => opt.id === value.exportStandard);

  function selectDomain(nextDomain: ProjectDomain) {
    const preset = getDomainPreset(nextDomain);
    onChange({
      ...value,
      domain: nextDomain,
      methodology: preset.defaultMethodology,
      exportStandard: preset.defaultExportStandard,
      prioritizationMethod: preset.defaultPrioritization,
      customPrioritization: preset.defaultPrioritization === 'custom' ? value.customPrioritization : null,
      writingSyntax: preset.defaultSyntax,
      enabledTools: preset.defaultTools,
    });
  }

  return (
    <div className="template-fields-stack">
      {showDomainSelect && (
        <div className="template-field-group">
          <label htmlFor="tpl-domain">Ámbito / Carrera del proyecto</label>
          <select
            id="tpl-domain"
            value={value.domain}
            onChange={(e) => selectDomain(e.target.value as ProjectDomain)}
          >
            {DOMAIN_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>{preset.label}</option>
            ))}
          </select>
          <p className="field-hint">{domainPreset.summary}</p>
        </div>
      )}

      <div className="template-two-col">
        <div className="template-field-group">
          <label htmlFor="tpl-methodology">Metodología de trabajo</label>
          <select
            id="tpl-methodology"
            value={value.methodology}
            onChange={(e) => onChange({ ...value, methodology: e.target.value as ProjectMethodology })}
          >
            {METHODOLOGY_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
          </select>
          <p className="field-hint">
            {methodologyOption?.description}
            {methodologyProfile.steps.length > 0 && (
              <> <strong>Proceso:</strong> {methodologyProfile.steps.map((step) => step.label).join(' → ')}.</>
            )}
            {' '}Un requisito queda listo {readinessSummary({ methodology: value.methodology, prioritizationMethod: value.prioritizationMethod })}.
          </p>
        </div>

        <div className="template-field-group">
          <label htmlFor="tpl-prioritization">Método de priorización / Matriz</label>
          <select
            id="tpl-prioritization"
            value={value.prioritizationMethod}
            onChange={(e) => {
              const method = e.target.value as PrioritizationMethod;
              onChange({
                ...value,
                prioritizationMethod: method,
                customPrioritization:
                  method === 'custom'
                    ? (value.customPrioritization ?? { name: '', description: '' })
                    : null,
              });
            }}
          >
            {PRIORITIZATION_METHODS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
          <p className="field-hint">
            <strong>{priorityMeta.origin}:</strong> {priorityMeta.summary}
          </p>
        </div>
      </div>

      <DisclosureSection
        className="template-advanced-disclosure"
        summary="Estándar de entrega y formato de redacción"
        badge={standardOption?.label.split(' (')[0] ?? value.exportStandard}
      >
        <div className="template-two-col">
          <div className="template-field-group">
            <label htmlFor="tpl-export-standard">Estándar / Plantilla de entrega</label>
            <select
              id="tpl-export-standard"
              value={value.exportStandard}
              onChange={(e) => onChange({ ...value, exportStandard: e.target.value as ProjectExportStandard })}
            >
              {EXPORT_STANDARD_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
            <p className="field-hint"><strong>Estructura del documento:</strong> {standardOption?.structure}</p>
          </div>

          <div className="template-field-group">
            <label htmlFor="tpl-syntax">Asistente de redacción</label>
            <select
              id="tpl-syntax"
              value={value.writingSyntax}
              onChange={(e) => onChange({ ...value, writingSyntax: e.target.value as WritingSyntax })}
            >
              {WRITING_SYNTAX_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            <p className="field-hint">
              {WRITING_SYNTAX_OPTIONS.find((s) => s.id === value.writingSyntax)?.hint}
            </p>
          </div>
        </div>
      </DisclosureSection>

      {value.prioritizationMethod === 'custom' && (
        <div className="custom-priority-box">
          <label htmlFor="tpl-custom-priority-name">Nombre de tu método de priorización</label>
          <input
            id="tpl-custom-priority-name"
            type="text"
            required
            maxLength={80}
            placeholder="Ej. Rúbrica docente 1–10 o Triaje clínico"
            value={value.customPrioritization?.name ?? ''}
            onChange={(e) =>
              onChange({
                ...value,
                customPrioritization: {
                  name: e.target.value,
                  description: value.customPrioritization?.description ?? '',
                },
              })
            }
          />
          <label htmlFor="tpl-custom-priority-desc">Explica cómo se evalúa o qué significa tu escala</label>
          <textarea
            id="tpl-custom-priority-desc"
            rows={2}
            required
            maxLength={500}
            placeholder="Ej. Nivel 1: obligatorio por norma legal; Nivel 2: mejora clave; Nivel 3: opcional."
            value={value.customPrioritization?.description ?? ''}
            onChange={(e) =>
              onChange({
                ...value,
                customPrioritization: {
                  name: value.customPrioritization?.name ?? '',
                  description: e.target.value,
                },
              })
            }
          />
        </div>
      )}

      {(() => {
        const enabledCount = TOOL_TOGGLES.filter((tool) => value.enabledTools[tool.key]).length;
        const anyToolEnabled = enabledCount > 0;

        function toggleAllTools(enable: boolean) {
          onChange({
            ...value,
            enabledTools: {
              attachments: enable,
              measurements: enable,
              checklist: enable,
              customTables: enable,
              nfrIso25010: enable,
              glossary: enable,
              assumptionsConstraints: enable,
            },
          });
        }

        return (
          <div className="settings-group-card">
            <div className="settings-group-master">
              <div className="settings-row-copy">
                <strong>Herramientas técnicas del proyecto</strong>
                <small>
                  {anyToolEnabled
                    ? `${enabledCount} de ${TOOL_TOGGLES.length} activas. Apaga esto si solo necesitas un proyecto simple.`
                    : 'Modo simple: solo usarás contexto, preguntas y requisitos básicos.'}
                </small>
              </div>
              <label className="ui-switch" aria-label="Activar o desactivar todas las herramientas técnicas">
                <input
                  type="checkbox"
                  checked={anyToolEnabled}
                  onChange={(e) => toggleAllTools(e.target.checked)}
                />
                <span className="ui-switch-track" aria-hidden="true" />
              </label>
            </div>

            {anyToolEnabled && (
              <details className="starter-preview-details">
                <summary>Elegir herramientas ({enabledCount} de {TOOL_TOGGLES.length} activas)</summary>
                <div className="settings-rows-list">
                  {TOOL_TOGGLES.map((tool) => {
                    const active = value.enabledTools[tool.key];
                    return (
                      <div key={tool.key} className="settings-row">
                        <div className="settings-row-copy">
                          <strong>{tool.label}</strong>
                          <small>{tool.description}</small>
                        </div>
                        <label className="ui-switch" aria-label={tool.label}>
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={(e) =>
                              onChange({
                                ...value,
                                enabledTools: { ...value.enabledTools, [tool.key]: e.target.checked },
                              })
                            }
                          />
                          <span className="ui-switch-track" aria-hidden="true" />
                        </label>
                      </div>
                    );
                  })}
                </div>
              </details>
            )}
          </div>
        );
      })()}

      {showStarterQuestionsOption && onIncludeStarterQuestionsChange && (
        <div className="settings-group-card">
          <div className="settings-group-master">
            <div className="settings-row-copy">
              <strong>Agregar {domainPreset.starterQuestions.length} preguntas guía al crear el proyecto</strong>
              <small>
                Requisia las crea automáticamente en tu sección de Preguntas para ayudarte a arrancar (puedes editarlas o borrarlas).
              </small>
            </div>
            <label className="ui-switch" aria-label="Agregar preguntas guía iniciales">
              <input
                type="checkbox"
                checked={includeStarterQuestions}
                onChange={(e) => onIncludeStarterQuestionsChange(e.target.checked)}
              />
              <span className="ui-switch-track" aria-hidden="true" />
            </label>
          </div>

          <details className="starter-preview-details" open={includeStarterQuestions}>
            <summary>Ver las {domainPreset.starterQuestions.length} preguntas sugeridas</summary>
            <ol className="starter-preview-list">
              {domainPreset.starterQuestions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ol>
          </details>
        </div>
      )}
    </div>
  );
}

export function ProjectTemplateSettingsDrawer({
  projectId,
  initialConfig,
}: {
  readonly projectId: string;
  readonly initialConfig: ProjectTemplateConfig;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<ProjectTemplateConfig>(initialConfig);
  const { pending, error, errorRef, mutate } = useFormMutation();

  function openDrawer() {
    setConfig(initialConfig);
    setOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const customPrioritization: ProjectCustomPrioritization | null =
      config.prioritizationMethod === 'custom' && config.customPrioritization
        ? {
            name: config.customPrioritization.name.trim(),
            description: config.customPrioritization.description.trim(),
          }
        : null;

    await mutate({
      url: `/api/projects/${projectId}/template`,
      method: 'PUT',
      body: {
        domain: config.domain,
        methodology: config.methodology,
        exportStandard: config.exportStandard,
        prioritizationMethod: config.prioritizationMethod,
        customPrioritization,
        writingSyntax: config.writingSyntax,
        enabledTools: config.enabledTools,
      },
      fallbackError: 'No se pudo actualizar la plantilla del proyecto.',
      toastMessage: 'Plantilla y metodología actualizadas.',
      onSuccess: () => {
        setOpen(false);
        router.refresh();
      },
    });
  }

  return (
    <>
      <button type="button" className="secondary-button compact-button" onClick={openDrawer}>
        Configurar plantilla y metodología
      </button>
      <SlideDrawer open={open} title="Plantilla, estándar y priorización" onClose={() => setOpen(false)}>
        <form className="drawer-editor-form" onSubmit={submit}>
          <ProjectTemplateFields value={config} onChange={setConfig} />
          {config.prioritizationMethod !== initialConfig.prioritizationMethod && initialConfig.prioritizationMethod !== 'none' && (
            <p className="field-hint priority-change-warning" role="note">
              Las prioridades ya asignadas con {getPrioritizationMeta(initialConfig.prioritizationMethod).shortLabel} no se borran,
              pero dejarán de contar: cada requisito mostrará su prioridad anterior hasta que lo vuelvas a priorizar con el nuevo método.
              Si regresas a {getPrioritizationMeta(initialConfig.prioritizationMethod).shortLabel}, se recuperan.
            </p>
          )}
          <FormError error={error} errorRef={errorRef} id="template-settings-error" />
          <SubmitButton pending={pending} label="Guardar configuración" pendingLabel="Guardando…" />
        </form>
      </SlideDrawer>
    </>
  );
}
