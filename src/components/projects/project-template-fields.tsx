'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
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
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

const TOOL_TOGGLES: readonly { key: keyof ProjectEnabledTools; label: string }[] = [
  { key: 'attachments', label: 'Planos e imágenes adjuntas' },
  { key: 'measurements', label: 'Medidas y parámetros numéricos' },
  { key: 'checklist', label: 'Checklists interactivos' },
  { key: 'customTables', label: 'Tablas personalizadas' },
  { key: 'nfrIso25010', label: 'Calidad NFR (ISO/IEC 25010:2023)' },
  { key: 'glossary', label: 'Glosario de términos (IREB)' },
  { key: 'assumptionsConstraints', label: 'Supuestos y restricciones' },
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
        </div>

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
        </div>
      </div>

      <div className="template-two-col">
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

      <fieldset className="tools-fieldset">
        <legend>Herramientas y bloques activos en el proyecto</legend>
        <div className="tools-checkbox-grid">
          {TOOL_TOGGLES.map((tool) => (
            <label key={tool.key} className="tool-checkbox-item">
              <input
                type="checkbox"
                checked={value.enabledTools[tool.key]}
                onChange={(e) =>
                  onChange({
                    ...value,
                    enabledTools: { ...value.enabledTools, [tool.key]: e.target.checked },
                  })
                }
              />
              <span>{tool.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {showStarterQuestionsOption && onIncludeStarterQuestionsChange && (
        <div className="starter-questions-box">
          <label className="tool-checkbox-item">
            <input
              type="checkbox"
              checked={includeStarterQuestions}
              onChange={(e) => onIncludeStarterQuestionsChange(e.target.checked)}
            />
            <span>
              <strong>Incluir {domainPreset.starterQuestions.length} preguntas guía iniciales</strong> para {domainPreset.label}
            </span>
          </label>
          <p className="field-hint">
            Se crean abiertas y sin respuestas inventadas para ayudarte a arrancar el análisis de inmediato (puedes editarlas o borrarlas).
          </p>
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
          <FormError error={error} errorRef={errorRef} id="template-settings-error" />
          <SubmitButton pending={pending} label="Guardar configuración" pendingLabel="Guardando…" />
        </form>
      </SlideDrawer>
    </>
  );
}
