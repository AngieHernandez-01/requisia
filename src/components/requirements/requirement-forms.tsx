'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { analyzeRequirementQuality } from '../../features/discovery/requirement-quality.ts';
import { DisclosureSection } from '../ui/disclosure-section.tsx';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

const BDD_TEMPLATE = 'Dado [contexto inicial],\ncuando [acción del usuario],\nentonces [resultado verificable].';
const ERROR_CASE_TEMPLATE = 'Si [condición de error o dato inválido],\nentonces el sistema [informa el motivo y conserva el estado válido].';

export function RequirementForm({
  projectId,
  sources,
  requirement,
  onSaved,
}: {
  readonly projectId: string;
  readonly sources: readonly { id: string; title: string }[];
  readonly requirement?: {
    id: number;
    statement: string;
    kind?: string;
    nfrCategory?: string | null;
    verificationMethod?: string | null;
    sourceId: string | null;
    acceptanceCriterion: string | null;
  };
  readonly onSaved?: () => void;
}) {
  const router = useRouter();
  const criterionRef = useRef<HTMLTextAreaElement>(null);
  const [statementPreview, setStatementPreview] = useState(requirement?.statement ?? '');
  const [criterionPreview, setCriterionPreview] = useState(requirement?.acceptanceCriterion ?? '');
  const [selectedKind, setSelectedKind] = useState(requirement?.kind ?? 'functional');
  const { pending, error, errorRef, mutate } = useFormMutation();

  const qualityHints = analyzeRequirementQuality(statementPreview, criterionPreview);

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
        nfrCategory: data.get('kind') === 'non_functional' ? (data.get('nfrCategory') || null) : null,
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
  return (
    <form className="requirement-form" onSubmit={submit}>
      <label htmlFor={`${prefix}-statement`}>Enunciado del requisito</label>
      <textarea
        id={`${prefix}-statement`}
        name="statement"
        rows={3}
        required
        maxLength={5000}
        defaultValue={requirement?.statement ?? ''}
        onChange={(event) => setStatementPreview(event.target.value)}
        placeholder="Describe lo que el sistema debe hacer"
      />
      <label htmlFor={`${prefix}-kind`}>Tipo de requisito</label>
      <select
        id={`${prefix}-kind`}
        name="kind"
        value={selectedKind}
        onChange={(event) => setSelectedKind(event.target.value)}
      >
        <option value="functional">Funcional (FR) · comportamiento del sistema</option>
        <option value="non_functional">No funcional (NFR) · rendimiento, seguridad, usabilidad</option>
      </select>
      {selectedKind === 'non_functional' && (
        <>
          <label htmlFor={`${prefix}-nfr-category`}>Categoría de calidad NFR <span>Opcional · ISO 29148</span></label>
          <select id={`${prefix}-nfr-category`} name="nfrCategory" defaultValue={requirement?.nfrCategory ?? ''}>
            <option value="">Sin categoría</option>
            <option value="performance">Rendimiento</option>
            <option value="security">Seguridad</option>
            <option value="usability">Usabilidad</option>
            <option value="reliability">Disponibilidad / Fiabilidad</option>
            <option value="maintainability">Mantenibilidad</option>
            <option value="compatibility">Compatibilidad</option>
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
  if (requirement.state === 'reviewed') return <p className="criterion-review-status reviewed">Criterio revisado explícitamente</p>;
  if (requirement.state !== 'pending') return <p className="criterion-review-status">Sin revisión solicitada</p>;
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
}: {
  readonly projectId: string;
  readonly requirement: { id: number; priority: string | null; priorityRationale: string | null };
}) {
  const router = useRouter();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    await mutate({
      url: `/api/projects/${projectId}/requirements/${requirement.id}/priority`,
      method: 'PUT',
      body: { category: data.get('category'), rationale: data.get('rationale') },
      fallbackError: 'No se pudo guardar la prioridad.',
      onSuccess: () => {
        if (detailsRef.current) detailsRef.current.open = false;
        router.refresh();
      },
    });
  }

  const prefix = `requirement-${requirement.id}-priority`;
  return (
    <DisclosureSection
      className="priority-disclosure"
      summary="Priorizar con MoSCoW"
      detailsRef={detailsRef}
    >
      <form className="priority-form" onSubmit={submit}>
        <label htmlFor={`${prefix}-category`}>Categoría de prioridad</label>
        <select id={`${prefix}-category`} name="category" required defaultValue={requirement.priority ?? ''}>
          <option value="" disabled>Elige una categoría</option>
          {priorityChoices.map((choice) => (
            <option key={choice.value} value={choice.value}>{choice.label}</option>
          ))}
        </select>
        <label htmlFor={`${prefix}-rationale`}>Justificación de esta prioridad</label>
        <textarea
          id={`${prefix}-rationale`}
          name="rationale"
          rows={3}
          required
          maxLength={2000}
          defaultValue={requirement.priorityRationale ?? ''}
          placeholder="¿Qué beneficio, costo o límite explica esta decisión?"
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
