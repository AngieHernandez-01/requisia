'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { analyzeRequirementQuality } from '../../features/discovery/requirement-quality.ts';
import {
  getPrioritizationMeta,
  ISO_25010_2023_CATEGORIES,
  WRITING_SYNTAX_OPTIONS,
  type FlexiblePriorityData,
  type PrioritizationMethod,
  type ProjectCustomPrioritization,
  type WritingSyntax,
} from '../../features/discovery/templates.ts';
import { DisclosureSection } from '../ui/disclosure-section.tsx';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { PencilIcon } from '../ui/icons.tsx';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

const BDD_TEMPLATE = 'Dado [contexto inicial],\ncuando [acción del usuario],\nentonces [resultado verificable].';
const ERROR_CASE_TEMPLATE = 'Si [condición de error o dato inválido],\nentonces el sistema [informa el motivo y conserva el estado válido].';

export function RequirementForm({
  projectId,
  sources,
  requirement,
  writingSyntax = 'free',
  showNfrCategory = true,
  onSaved,
}: {
  readonly projectId: string;
  readonly sources: readonly { id: string; title: string }[];
  readonly showNfrCategory?: boolean;
  readonly requirement?: {
    id: number;
    statement: string;
    kind?: string;
    nfrCategory?: string | null;
    verificationMethod?: string | null;
    sourceId: string | null;
    acceptanceCriterion: string | null;
  };
  readonly writingSyntax?: WritingSyntax;
  readonly onSaved?: () => void;
}) {
  const router = useRouter();
  const statementRef = useRef<HTMLTextAreaElement>(null);
  const criterionRef = useRef<HTMLTextAreaElement>(null);
  const [statementPreview, setStatementPreview] = useState(requirement?.statement ?? '');
  const [criterionPreview, setCriterionPreview] = useState(requirement?.acceptanceCriterion ?? '');
  const [selectedKind, setSelectedKind] = useState(requirement?.kind ?? 'functional');
  const { pending, error, errorRef, mutate } = useFormMutation();

  const qualityHints = analyzeRequirementQuality(statementPreview, criterionPreview, writingSyntax);

  function insertTemplate(template: string, marker: string) {
    const field = criterionRef.current;
    if (!field) return;
    if (!field.value.trim()) {
      field.value = template;
    } else if (!field.value.includes(marker)) {
      field.value = `${field.value.trimEnd()}\n\n${template}`;
    }
    setCriterionPreview(field.value);
    field.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const sourceId = String(data.get('sourceId') ?? '');

    await mutate({
      url: `/api/projects/${projectId}/requirements${requirement ? `/${requirement.id}` : ''}`,
      method: requirement ? 'PATCH' : 'POST',
      body: {
        statement: data.get('statement'),
        kind: data.get('kind') || 'functional',
        // A hidden category is omitted (not nulled) so a disabled tool never erases saved data.
        ...(data.get('kind') !== 'non_functional'
          ? { nfrCategory: null }
          : showNfrCategory ? { nfrCategory: data.get('nfrCategory') || null } : {}),
        verificationMethod: data.get('verificationMethod') || null,
        sourceId: sourceId || null,
        acceptanceCriterion: data.get('acceptanceCriterion'),
        meaningChanged: data.get('meaningChanged') === 'on',
      },
      fallbackError: 'No se pudo guardar el requisito.',
      toastMessage: requirement ? 'Requisito actualizado.' : 'Borrador de requisito guardado.',
      onSuccess: () => {
        if (!requirement) {
          form.reset();
          setStatementPreview('');
          setCriterionPreview('');
        } else {
          const meaningBox = form.elements.namedItem('meaningChanged');
          if (meaningBox instanceof HTMLInputElement) meaningBox.checked = false;
          const parentDetails = form.closest('details');
          if (parentDetails) parentDetails.open = false;
        }
        onSaved?.();
        router.refresh();
      },
    });
  }

  const prefix = requirement ? `requirement-${requirement.id}` : 'new-requirement';
  const earsTemplate = WRITING_SYNTAX_OPTIONS.find((s) => s.id === 'ears')?.template ?? '';
  const storyTemplate = WRITING_SYNTAX_OPTIONS.find((s) => s.id === 'user_story')?.template ?? '';

  function insertStatementTemplate(template: string) {
    const textarea = statementRef.current;
    if (!textarea) return;
    textarea.value = textarea.value.trim() ? `${textarea.value.trim()}\n${template}` : template;
    setStatementPreview(textarea.value);
    textarea.focus();
  }

  const optionalFields = (
    <>
      <label htmlFor={`${prefix}-kind`}>Tipo de requisito</label>
      <select
        id={`${prefix}-kind`}
        name="kind"
        value={selectedKind}
        onChange={(event) => setSelectedKind(event.target.value)}
      >
        <option value="functional">Funcional (FR) · comportamiento o alcance</option>
        <option value="non_functional">No funcional (NFR) · calidad, seguridad, rendimiento, normativa</option>
      </select>
      {selectedKind === 'non_functional' && showNfrCategory && (
        <>
          <label htmlFor={`${prefix}-nfr-category`}>Categoría de calidad NFR <span>Opcional · ISO/IEC 25010:2023</span></label>
          <select
            id={`${prefix}-nfr-category`}
            name="nfrCategory"
            defaultValue={requirement?.nfrCategory === 'usability' ? 'interaction' : (requirement?.nfrCategory ?? '')}
          >
            <option value="">Sin categoría</option>
            {ISO_25010_2023_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </>
      )}
      <label htmlFor={`${prefix}-verification`}>Método de verificación <span>Opcional · IEEE 29148</span></label>
      <select id={`${prefix}-verification`} name="verificationMethod" defaultValue={requirement?.verificationMethod ?? ''}>
        <option value="">Sin definir</option>
        <option value="test">Prueba (Test) · ejecución verificable</option>
        <option value="inspection">Inspección · revisión de documento o código</option>
        <option value="demonstration">Demostración · validación visual en ejecución</option>
        <option value="analysis">Análisis · cálculo, métrica o modelo</option>
      </select>
      <label htmlFor={`${prefix}-source`}>Fuente de este proyecto <span>Opcional</span></label>
      <select id={`${prefix}-source`} name="sourceId" defaultValue={requirement?.sourceId ?? ''}>
        <option value="">Sin fuente</option>
        {sources.map((source) => (
          <option key={source.id} value={source.id}>{source.title}</option>
        ))}
      </select>
      <div className="field-label-row">
        <label htmlFor={`${prefix}-criterion`}>Criterio de aceptación <span>Opcional</span></label>
        <div className="template-actions">
          <button type="button" className="ghost-action" onClick={() => insertTemplate(BDD_TEMPLATE, 'Dado ')}>
            Plantilla Dado / Cuando / Entonces
          </button>
          <button type="button" className="ghost-action" onClick={() => insertTemplate(ERROR_CASE_TEMPLATE, 'Si ')}>
            Caso de error (Si falla…)
          </button>
        </div>
      </div>
      <textarea
        ref={criterionRef}
        id={`${prefix}-criterion`}
        name="acceptanceCriterion"
        rows={3}
        maxLength={5000}
        defaultValue={requirement?.acceptanceCriterion ?? ''}
        onChange={(event) => setCriterionPreview(event.target.value)}
        placeholder="¿Cómo sabremos que se cumple?"
      />
    </>
  );

  return (
    <form className="requirement-form" onSubmit={submit}>
      <div className="field-label-row">
        <label htmlFor={`${prefix}-statement`}>Enunciado del requisito</label>
        <div className="template-actions">
          <button type="button" className="ghost-action" onClick={() => insertStatementTemplate(earsTemplate)}>
            Plantilla EARS
          </button>
          <button type="button" className="ghost-action" onClick={() => insertStatementTemplate(storyTemplate)}>
            Historia de Usuario
          </button>
        </div>
      </div>
      <textarea
        ref={statementRef}
        id={`${prefix}-statement`}
        name="statement"
        rows={3}
        required
        maxLength={5000}
        defaultValue={requirement?.statement ?? ''}
        onChange={(event) => setStatementPreview(event.target.value)}
        placeholder={
          writingSyntax === 'user_story'
            ? storyTemplate
            : writingSyntax === 'ears'
              ? earsTemplate
              : 'Describe lo que el sistema o proyecto debe cumplir'
        }
      />
      {requirement ? (
        optionalFields
      ) : (
        <DisclosureSection
          className="requirement-optional-disclosure"
          summary="Más detalles opcionales (tipo, fuente, criterio)"
        >
          <div className="requirement-optional-fields">{optionalFields}</div>
        </DisclosureSection>
      )}
      {qualityHints.length > 0 && (
        <aside className="quality-hints" aria-label="Sugerencias educativas de redacción ISO 29148">
          <strong>Revisión educativa de claridad (opcional · no bloquea guardar)</strong>
          <ul>
            {qualityHints.map((hint) => (
              <li key={hint.kind}>{hint.message}</li>
            ))}
          </ul>
        </aside>
      )}
      {requirement && (
        <div className="criterion-meaning-declaration">
          <label htmlFor={`${prefix}-meaning-changed`}>
            <input id={`${prefix}-meaning-changed`} name="meaningChanged" type="checkbox" />
            Este cambio modifica el significado del requisito
          </label>
          <p>
            Márcalo solo si cambia lo que el requisito exige. El criterio quedará pendiente hasta que confirmes que revisaste esta versión.
          </p>
        </div>
      )}
      <p className="field-hint">
        Puedes guardar el borrador sin completar los campos opcionales. Se señalará lo que falta; guardar no significa aprobación.
      </p>
      <FormError error={error} errorRef={errorRef} />
      <SubmitButton pending={pending} label={requirement ? 'Guardar cambios' : 'Guardar borrador'} />
    </form>
  );
}

export function RequirementEditDrawer({
  projectId,
  requirementCode,
  sources,
  requirement,
  writingSyntax = 'free',
  showNfrCategory = true,
}: {
  readonly projectId: string;
  readonly requirementCode: string;
  readonly sources: readonly { id: string; title: string }[];
  readonly requirement: {
    id: number;
    statement: string;
    kind?: string;
    nfrCategory?: string | null;
    verificationMethod?: string | null;
    sourceId: string | null;
    acceptanceCriterion: string | null;
  };
  readonly writingSyntax?: WritingSyntax;
  readonly showNfrCategory?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="requirement-edit-drawer-wrap">
      <button
        type="button"
        className="secondary-button requirement-edit-trigger"
        onClick={() => setOpen(true)}
      >
        <PencilIcon size={14} />
        <span>Editar {requirementCode}</span>
      </button>
      <SlideDrawer open={open} title={`Editar ${requirementCode}`} onClose={() => setOpen(false)}>
        <RequirementForm
          projectId={projectId}
          sources={sources}
          requirement={requirement}
          writingSyntax={writingSyntax}
          showNfrCategory={showNfrCategory}
          onSaved={() => setOpen(false)}
        />
      </SlideDrawer>
    </div>
  );
}

export function CriterionReviewForm({
  projectId,
  requirement,
}: {
  readonly projectId: string;
  readonly requirement: { id: number; revision: number; acceptanceCriterion: string | null; state: 'not_requested' | 'pending' | 'reviewed' };
}) {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    await mutate({
      url: `/api/projects/${projectId}/requirements/${requirement.id}/criterion-review`,
      method: 'PUT',
      body: { revision: Number(data.get('revision')) },
      fallbackError: 'No se pudo confirmar la revisión. Recarga para ver la versión actual.',
      onSuccess: () => router.refresh(),
    });
  }

  if (!requirement.acceptanceCriterion) return null;
  if (requirement.state === 'reviewed') return <p className="criterion-review-status reviewed">Criterio revisado</p>;
  // Nothing to show until an edit changes the requirement's meaning and asks for a review.
  if (requirement.state !== 'pending') return null;
  return (
    <form className="criterion-review-form" onSubmit={submit}>
      <p className="criterion-review-status pending">Pendiente de revisión</p>
      <p>Confirma solo después de revisar el criterio que aparece arriba.</p>
      <input type="hidden" name="revision" value={requirement.revision} />
      <FormError error={error} errorRef={errorRef} />
      <SubmitButton pending={pending} label="Confirmar que revisé este criterio" pendingLabel="Confirmando…" />
    </form>
  );
}

export function RequirementQuestionLinksForm({
  projectId,
  requirement,
  questions,
}: {
  readonly projectId: string;
  readonly requirement: { id: number; questionLinks: readonly { id: string; prompt: string }[] };
  readonly questions: readonly { id: string; prompt: string; status: 'open' | 'resolved' }[];
}) {
  const router = useRouter();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const questionIds = Array.from(new FormData(event.currentTarget).getAll('questionIds')).map(String);

    await mutate({
      url: `/api/projects/${projectId}/requirements/${requirement.id}/questions`,
      method: 'PUT',
      body: { questionIds },
      fallbackError: 'No se pudieron guardar las preguntas vinculadas.',
      onSuccess: () => {
        if (detailsRef.current) detailsRef.current.open = false;
        router.refresh();
      },
    });
  }

  const prefix = `requirement-${requirement.id}-question`;
  const selectedIds = new Set(requirement.questionLinks.map(({ id }) => id));
  return (
    <DisclosureSection
      className="requirement-question-disclosure"
      summary="Vincular preguntas"
      detailsRef={detailsRef}
    >
      <form className="requirement-question-form" onSubmit={submit}>
        {questions.length ? (
          <fieldset>
            <legend>Preguntas de este proyecto</legend>
            {questions.map((question) => (
              <label key={question.id} htmlFor={`${prefix}-${question.id}`}>
                <input
                  id={`${prefix}-${question.id}`}
                  type="checkbox"
                  name="questionIds"
                  value={question.id}
                  defaultChecked={selectedIds.has(question.id)}
                />
                <span>{question.prompt} · {question.status === 'open' ? 'abierta' : 'resuelta'}</span>
              </label>
            ))}
          </fieldset>
        ) : <p className="empty-question-links">No hay preguntas para vincular.</p>}
        <p className="field-hint">
          Las preguntas resueltas siguen disponibles. Guardar una lista vacía elimina los vínculos de este requisito.
        </p>
        <FormError error={error} errorRef={errorRef} />
        <SubmitButton pending={pending} label="Guardar preguntas vinculadas" />
      </form>
    </DisclosureSection>
  );
}

const priorityChoices = [
  { value: 'must', label: 'Must: imprescindible para la entrega' },
  { value: 'should', label: 'Should: importante, con alternativa temporal' },
  { value: 'could', label: 'Could: aporta valor si hay capacidad' },
  { value: 'wont', label: "Won't: no en esta entrega" },
] as const;

export function RequirementPriorityForm({
  projectId,
  requirement,
  prioritizationMethod = 'moscow',
  customPrioritization = null,
}: {
  readonly projectId: string;
  readonly requirement: {
    id: number;
    priority: string | null;
    priorityRationale: string | null;
    priorityData?: FlexiblePriorityData | null;
  };
  readonly prioritizationMethod?: PrioritizationMethod;
  readonly customPrioritization?: ProjectCustomPrioritization | null;
}) {
  const router = useRouter();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const { pending, error, errorRef, mutate } = useFormMutation();

  const meta = getPrioritizationMeta(prioritizationMethod);
  const existingData = requirement.priorityData?.method === prioritizationMethod ? requirement.priorityData : null;
  const existingRationale = existingData?.rationale ?? requirement.priorityRationale ?? '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const rationale = String(data.get('rationale') ?? '').trim();

    let body: Record<string, unknown>;
    if (prioritizationMethod === 'moscow') {
      body = { category: data.get('category'), rationale };
    } else if (meta.mode === 'categorical') {
      const value = String(data.get('value') ?? '');
      const opt = meta.options?.find((o) => o.value === value);
      body = { method: prioritizationMethod, value, label: opt?.label ?? value, rationale };
    } else if (prioritizationMethod === 'rice') {
      const reach = Number(data.get('reach') || 0);
      const impact = Number(data.get('impact') || 1);
      const confidence = Number(data.get('confidence') || 80);
      const effort = Math.max(0.1, Number(data.get('effort') || 1));
      const score = Math.round(((reach * impact * (confidence / 100)) / effort) * 100) / 100;
      body = {
        method: 'rice',
        value: String(score),
        label: `RICE ${score}`,
        score,
        metrics: { reach, impact, confidence, effort },
        rationale,
      };
    } else if (prioritizationMethod === 'wsjf') {
      const businessValue = Number(data.get('businessValue') || 1);
      const timeCriticality = Number(data.get('timeCriticality') || 1);
      const riskReduction = Number(data.get('riskReduction') || 1);
      const jobSize = Math.max(1, Number(data.get('jobSize') || 1));
      const score = Math.round(((businessValue + timeCriticality + riskReduction) / jobSize) * 100) / 100;
      body = {
        method: 'wsjf',
        value: String(score),
        label: `WSJF ${score}`,
        score,
        metrics: { businessValue, timeCriticality, riskReduction, jobSize },
        rationale,
      };
    } else if (prioritizationMethod === 'expert_judgment') {
      const score = Number(data.get('likertScore') || 3);
      const judges = Number(data.get('judges') || 1);
      body = {
        method: 'expert_judgment',
        value: `${score}/5`,
        label: `Juicio de expertos: ${score}/5 (${judges} ${judges === 1 ? 'juez' : 'jueces'})`,
        score,
        metrics: { judges },
        rationale,
      };
    } else if (prioritizationMethod === 'weighted_matrix') {
      const score = Number(data.get('weightedScore') || 50);
      const criteria = String(data.get('criteria') ?? '').trim();
      body = {
        method: 'weighted_matrix',
        value: `${score}/100`,
        label: `Matriz ponderada: ${score}/100`,
        score,
        ...(criteria ? { metrics: { criteria } } : {}),
        rationale,
      };
    } else {
      const value = String(data.get('customValue') ?? '').trim();
      body = {
        method: 'custom',
        value,
        label: customPrioritization?.name ? `${customPrioritization.name}: ${value}` : value,
        rationale,
      };
    }

    await mutate({
      url: `/api/projects/${projectId}/requirements/${requirement.id}/priority`,
      method: 'PUT',
      body,
      fallbackError: 'No se pudo guardar la prioridad.',
      onSuccess: () => {
        if (detailsRef.current) detailsRef.current.open = false;
        router.refresh();
      },
    });
  }

  const prefix = `requirement-${requirement.id}-priority`;
  const summaryLabel =
    prioritizationMethod === 'moscow'
      ? 'Priorizar con MoSCoW'
      : `Priorizar (${customPrioritization?.name || meta.shortLabel})`;

  return (
    <DisclosureSection
      className="priority-disclosure"
      summary={summaryLabel}
      detailsRef={detailsRef}
    >
      <form className="priority-form" onSubmit={submit}>
        {prioritizationMethod === 'moscow' && (
          <>
            <label htmlFor={`${prefix}-category`}>Categoría de prioridad</label>
            <select id={`${prefix}-category`} name="category" required defaultValue={requirement.priority ?? ''}>
              <option value="" disabled>Elige una categoría</option>
              {priorityChoices.map((choice) => (
                <option key={choice.value} value={choice.value}>{choice.label}</option>
              ))}
            </select>
          </>
        )}

        {prioritizationMethod !== 'moscow' && meta.mode === 'categorical' && meta.options && (
          <>
            <label htmlFor={`${prefix}-value`}>{meta.label}</label>
            <select id={`${prefix}-value`} name="value" required defaultValue={existingData?.value ?? ''}>
              <option value="" disabled>Elige una clasificación</option>
              {meta.options.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </>
        )}

        {prioritizationMethod === 'rice' && (
          <div className="priority-metrics-grid">
            <label>
              <span>Alcance (Reach)</span>
              <input type="number" name="reach" min={1} max={1000000} step="1" required defaultValue={Number(existingData?.metrics?.reach ?? 100)} />
            </label>
            <label>
              <span>Impacto (0.25–3)</span>
              <select name="impact" defaultValue={String(existingData?.metrics?.impact ?? '2')}>
                <option value="3">3 · Masivo</option>
                <option value="2">2 · Alto</option>
                <option value="1">1 · Medio</option>
                <option value="0.5">0.5 · Bajo</option>
                <option value="0.25">0.25 · Mínimo</option>
              </select>
            </label>
            <label>
              <span>Confianza (%)</span>
              <input type="number" name="confidence" min={10} max={100} step="5" required defaultValue={Number(existingData?.metrics?.confidence ?? 80)} />
            </label>
            <label>
              <span>Esfuerzo (mes-persona)</span>
              <input type="number" name="effort" min={0.25} max={100} step="0.25" required defaultValue={Number(existingData?.metrics?.effort ?? 1)} />
            </label>
          </div>
        )}

        {prioritizationMethod === 'wsjf' && (
          <div className="priority-metrics-grid">
            <label>
              <span>Valor de negocio (1–20)</span>
              <input type="number" name="businessValue" min={1} max={20} required defaultValue={Number(existingData?.metrics?.businessValue ?? 8)} />
            </label>
            <label>
              <span>Criticidad temporal (1–20)</span>
              <input type="number" name="timeCriticality" min={1} max={20} required defaultValue={Number(existingData?.metrics?.timeCriticality ?? 5)} />
            </label>
            <label>
              <span>Reducción riesgo (1–20)</span>
              <input type="number" name="riskReduction" min={1} max={20} required defaultValue={Number(existingData?.metrics?.riskReduction ?? 5)} />
            </label>
            <label>
              <span>Tamaño (1–20)</span>
              <input type="number" name="jobSize" min={1} max={20} required defaultValue={Number(existingData?.metrics?.jobSize ?? 3)} />
            </label>
          </div>
        )}

        {prioritizationMethod === 'expert_judgment' && (
          <div className="priority-metrics-grid">
            <label>
              <span>Puntaje Likert (1.0 a 5.0)</span>
              <input type="number" name="likertScore" min={1} max={5} step="0.1" required defaultValue={Number(existingData?.score ?? 4)} />
            </label>
            <label>
              <span>Número de jueces / expertos</span>
              <input type="number" name="judges" min={1} max={100} step="1" required defaultValue={Number(existingData?.metrics?.judges ?? 3)} />
            </label>
          </div>
        )}

        {prioritizationMethod === 'weighted_matrix' && (
          <div className="priority-metrics-grid">
            <label>
              <span>Puntaje ponderado (0–100)</span>
              <input type="number" name="weightedScore" min={0} max={100} step="0.5" required defaultValue={Number(existingData?.score ?? 75)} />
            </label>
            <label>
              <span>Criterios evaluados (opcional)</span>
              <input type="text" name="criteria" maxLength={120} placeholder="Ej. Viabilidad 40%, Costo 30%, Impacto 30%" defaultValue={String(existingData?.metrics?.criteria ?? '')} />
            </label>
          </div>
        )}

        {prioritizationMethod === 'custom' && (
          <>
            {customPrioritization?.description && (
              <p className="field-hint">
                <strong>{customPrioritization.name}:</strong> {customPrioritization.description}
              </p>
            )}
            <label htmlFor={`${prefix}-custom-value`}>Valor o nivel asignado</label>
            <input
              id={`${prefix}-custom-value`}
              type="text"
              name="customValue"
              required
              maxLength={120}
              placeholder="Ej. Nivel 1, 9.5/10, Aprobado por comité…"
              defaultValue={existingData?.value ?? ''}
            />
          </>
        )}

        <label htmlFor={`${prefix}-rationale`}>Justificación de esta prioridad</label>
        <textarea
          id={`${prefix}-rationale`}
          name="rationale"
          rows={3}
          required
          maxLength={2000}
          defaultValue={existingRationale}
          placeholder="¿Qué beneficio, riesgo, evidencia o criterio explica esta decisión?"
        />
        <p className="field-hint">
          La prioridad guía el alcance de esta entrega; no aprueba ni completa el borrador.
        </p>
        <FormError error={error} errorRef={errorRef} />
        <SubmitButton pending={pending} label="Guardar prioridad" />
      </form>
    </DisclosureSection>
  );
}
