'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';

export function ProjectForm() {
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);
    const affectedPeople = String(data.get('affectedPeople') ?? '')
      .split('\n')
      .map((entry) => entry.trim())
      .filter(Boolean);

    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          problem: data.get('problem'),
          ...(affectedPeople.length ? { affectedPeople } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'No se pudo guardar el proyecto.');
        return;
      }
      window.location.assign(`/projects/${result.id}`);
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
    }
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
      {error && <p ref={errorRef} id="project-error" className="error" role="alert" tabIndex={-1}>{error}</p>}
      <button className="primary-button" type="submit">Crear proyecto</button>
      <details className="context-disclosure" data-context-details>
        <summary>Añadir contexto <span>Opcional</span></summary>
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
      </details>
    </form>
  );
}

export function ProjectContextForm({
  projectId,
  problem,
  affectedPeople,
}: {
  projectId: string;
  problem: string | null;
  affectedPeople: readonly string[] | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setPending(true);
    const data = new FormData(event.currentTarget);
    const nextProblem = String(data.get('problem') ?? '').trim();
    const nextPeople = String(data.get('affectedPeople') ?? '')
      .split('\n')
      .map((entry) => entry.trim())
      .filter(Boolean);

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          problem: nextProblem || null,
          affectedPeople: nextPeople.length ? nextPeople : null,
        }),
      });
      if (!response.ok) {
        const result = await response.json();
        setError(result.error ?? 'No se pudo actualizar el contexto.');
        return;
      }
      setSuccess('Contexto guardado.');
      router.refresh();
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
    } finally {
      setPending(false);
    }
  }

  return (
    <details className="context-edit-disclosure">
      <summary>Editar contexto</summary>
      <form className="context-edit-form" onSubmit={submit}>
        <label htmlFor={`context-problem-${projectId}`}>¿Qué problema quieres comprender?</label>
        <textarea id={`context-problem-${projectId}`} name="problem" rows={3} maxLength={2000} defaultValue={problem ?? ''} />
        <label htmlFor={`context-people-${projectId}`}>¿A quién afecta?</label>
        <textarea
          id={`context-people-${projectId}`}
          name="affectedPeople"
          rows={3}
          maxLength={2419}
          defaultValue={affectedPeople?.join('\n') ?? ''}
          placeholder="Ej. Estudiantes y docentes"
        />
        <p className="field-hint">Ambos campos son opcionales. Para quitar un dato, deja vacío su campo. Puedes incluir hasta 20 grupos, uno por línea.</p>
        {error && <p className="error" role="alert">{error}</p>}
        {success && <p className="success-message" role="status">{success}</p>}
        <button className="primary-button" type="submit" disabled={pending}>
          {pending ? 'Guardando…' : 'Guardar contexto'}
        </button>
      </form>
    </details>
  );
}

export function QuestionForm({ projectId }: { projectId: string }) {
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);

    try {
      const response = await fetch(`/api/projects/${projectId}/questions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: data.get('prompt') }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'No se pudo guardar la pregunta.');
        return;
      }
      window.location.reload();
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
    }
  }

  return (
    <form className="question-form" onSubmit={submit}>
      <label htmlFor="prompt">¿Qué pregunta abierta quieres añadir?</label>
      <div className="question-row">
        <textarea id="prompt" name="prompt" rows={2} required maxLength={1000} placeholder="Escribe una pregunta" />
        <button className="primary-button" type="submit">Añadir pregunta</button>
      </div>
      {error && <p ref={errorRef} id="question-error" className="error" role="alert" tabIndex={-1}>{error}</p>}
    </form>
  );
}

export function QuestionResolutionForm({ projectId, questionId }: { projectId: string; questionId: string }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);
    const answer = new FormData(event.currentTarget).get('answer');
    try {
      const response = await fetch(`/api/projects/${projectId}/questions/${questionId}/resolution`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ answer }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'No se pudo guardar la respuesta.');
        return;
      }
      window.location.reload();
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
    } finally {
      setPending(false);
    }
  }

  return (
    <details className="question-resolution-disclosure">
      <summary>Resolver pregunta</summary>
      <form className="question-resolution-form" onSubmit={submit}>
        <label htmlFor={`question-answer-${questionId}`}>Registrar respuesta</label>
        <textarea id={`question-answer-${questionId}`} name="answer" rows={2} required maxLength={5000} />
        {error && <p ref={errorRef} className="error" role="alert" tabIndex={-1}>{error}</p>}
        <button className="primary-button" type="submit" disabled={pending}>{pending ? 'Guardando…' : 'Guardar y resolver'}</button>
      </form>
    </details>
  );
}

export function ProjectSourceForm({ projectId }: { projectId: string }) {
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/projects/${projectId}/sources`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: data.get('title'), url: data.get('url') }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'No se pudo guardar la fuente.');
        return;
      }
      window.location.reload();
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
    }
  }

  return (
    <details className="source-disclosure">
      <summary>Añadir fuente</summary>
      <form className="source-form" onSubmit={submit}>
        <label htmlFor="source-title">Título</label>
        <input id="source-title" name="title" required maxLength={160} placeholder="Ej. Guía de investigación" />
        <label htmlFor="source-url">URL HTTP o HTTPS</label>
        <input id="source-url" name="url" type="url" required maxLength={2048} placeholder="https://ejemplo.org/guia" />
        <p className="field-hint">No incluyas contraseñas ni datos secretos en el enlace.</p>
        {error && <p ref={errorRef} className="error" role="alert" tabIndex={-1}>{error}</p>}
        <button className="primary-button" type="submit">Guardar fuente</button>
      </form>
    </details>
  );
}

export function ProjectNoteForm({
  projectId,
  sources,
  questions,
}: {
  projectId: string;
  sources: readonly { id: string; title: string; url: string }[];
  questions: readonly { id: string; prompt: string; status: 'open' | 'resolved'; answer?: string }[];
}) {
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);
    const sourceId = String(data.get('sourceId') ?? '');
    const questionId = String(data.get('questionId') ?? '');
    try {
      const response = await fetch(`/api/projects/${projectId}/notes`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          body: data.get('body'),
          ...(sourceId ? { sourceId } : {}),
          ...(questionId ? { questionId } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'No se pudo guardar la nota.');
        return;
      }
      window.location.reload();
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
    }
  }

  return (
    <form className="note-form" onSubmit={submit}>
      <label htmlFor="note-body">Escribe una nota</label>
      <textarea id="note-body" name="body" rows={3} required maxLength={5000} placeholder="Registra lo que observaste, sin completar respuestas pendientes." />
      <label htmlFor="note-source">Fuente relacionada <span>Opcional</span></label>
      <select id="note-source" name="sourceId" defaultValue="">
        <option value="">Sin fuente</option>
        {sources.map((source) => <option key={source.id} value={source.id}>{source.title}</option>)}
      </select>
      <label htmlFor="note-question">Pregunta relacionada <span>Opcional</span></label>
      <select id="note-question" name="questionId" defaultValue="">
        <option value="">Sin pregunta</option>
        {questions.map((question) => <option key={question.id} value={question.id}>{question.prompt} · {question.status === 'open' ? 'abierta' : 'resuelta'}</option>)}
      </select>
      <p className="field-hint">La nota puede guardarse sin vínculos. También puedes conservar el vínculo con una pregunta resuelta.</p>
      {error && <p ref={errorRef} className="error" role="alert" tabIndex={-1}>{error}</p>}
      <button className="primary-button" type="submit">Guardar nota</button>
    </form>
  );
}

export function RequirementForm({
  projectId,
  sources,
  requirement,
}: {
  projectId: string;
  sources: readonly { id: string; title: string }[];
  requirement?: { id: number; statement: string; sourceId: string | null; acceptanceCriterion: string | null };
}) {
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);
    const sourceId = String(data.get('sourceId') ?? '');
    try {
      const response = await fetch(`/api/projects/${projectId}/requirements${requirement ? `/${requirement.id}` : ''}`, {
        method: requirement ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          statement: data.get('statement'),
          sourceId: sourceId || null,
          acceptanceCriterion: data.get('acceptanceCriterion'),
          meaningChanged: data.get('meaningChanged') === 'on',
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'No se pudo guardar el requisito.');
        return;
      }
      window.location.reload();
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
    }
  }

  const prefix = requirement ? `requirement-${requirement.id}` : 'new-requirement';
  return (
    <form className="requirement-form" onSubmit={submit}>
      <label htmlFor={`${prefix}-statement`}>Enunciado del requisito</label>
      <textarea id={`${prefix}-statement`} name="statement" rows={3} required maxLength={5000} defaultValue={requirement?.statement ?? ''} placeholder="Describe lo que el sistema debe hacer" />
      <label htmlFor={`${prefix}-source`}>Fuente de este proyecto <span>Opcional</span></label>
      <select id={`${prefix}-source`} name="sourceId" defaultValue={requirement?.sourceId ?? ''}>
        <option value="">Sin fuente</option>
        {sources.map((source) => <option key={source.id} value={source.id}>{source.title}</option>)}
      </select>
      <label htmlFor={`${prefix}-criterion`}>Criterio de aceptación <span>Opcional</span></label>
      <textarea id={`${prefix}-criterion`} name="acceptanceCriterion" rows={3} maxLength={5000} defaultValue={requirement?.acceptanceCriterion ?? ''} placeholder="¿Cómo sabremos que se cumple?" />
      {requirement && (
        <div className="criterion-meaning-declaration">
          <label htmlFor={`${prefix}-meaning-changed`}>
            <input id={`${prefix}-meaning-changed`} name="meaningChanged" type="checkbox" />
            Este cambio modifica el significado del requisito
          </label>
          <p>Márcalo solo si cambia lo que el requisito exige. El criterio quedará pendiente hasta que confirmes que revisaste esta versión.</p>
        </div>
      )}
      <p className="field-hint">Puedes guardar el borrador sin completar los campos opcionales. Se señalará lo que falta; guardar no significa aprobación.</p>
      {error && <p ref={errorRef} className="error" role="alert" tabIndex={-1}>{error}</p>}
      <button className="primary-button" type="submit">{requirement ? 'Guardar cambios' : 'Guardar borrador'}</button>
    </form>
  );
}

export function CriterionReviewForm({ projectId, requirement }: {
  projectId: string;
  requirement: { id: number; revision: number; acceptanceCriterion: string | null; state: 'not_requested' | 'pending' | 'reviewed' };
}) {
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/projects/${projectId}/requirements/${requirement.id}/criterion-review`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ revision: Number(data.get('revision')) }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'No se pudo confirmar la revisión. Recarga para ver la versión actual.');
        return;
      }
      window.location.reload();
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
    }
  }

  if (!requirement.acceptanceCriterion) return null;
  if (requirement.state === 'reviewed') return <p className="criterion-review-status reviewed">Criterio revisado explícitamente</p>;
  if (requirement.state !== 'pending') return <p className="criterion-review-status">Sin revisión solicitada</p>;
  return (
    <form className="criterion-review-form" onSubmit={submit}>
      <p className="criterion-review-status pending">Pendiente de revisión</p>
      <p>Confirma solo después de revisar el criterio que aparece arriba.</p>
      <input type="hidden" name="revision" value={requirement.revision} />
      {error && <p ref={errorRef} className="error" role="alert" tabIndex={-1}>{error}</p>}
      <button className="primary-button" type="submit">Confirmar que revisé este criterio</button>
    </form>
  );
}

export function RequirementQuestionLinksForm({
  projectId,
  requirement,
  questions,
}: {
  projectId: string;
  requirement: { id: number; questionLinks: readonly { id: string; prompt: string }[] };
  questions: readonly { id: string; prompt: string; status: 'open' | 'resolved' }[];
}) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSaving(true);
    const questionIds = Array.from(new FormData(event.currentTarget).getAll('questionIds')).map(String);
    try {
      const response = await fetch(`/api/projects/${projectId}/requirements/${requirement.id}/questions`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ questionIds }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'No se pudieron guardar las preguntas vinculadas.');
        setSaving(false);
        return;
      }
      window.location.reload();
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
      setSaving(false);
    }
  }

  const prefix = `requirement-${requirement.id}-question`;
  const selectedIds = new Set(requirement.questionLinks.map(({ id }) => id));
  return (
    <details className="requirement-question-disclosure">
      <summary>Vincular preguntas</summary>
      <form className="requirement-question-form" onSubmit={submit}>
        {questions.length ? (
          <fieldset>
            <legend>Preguntas de este proyecto</legend>
            {questions.map((question) => (
              <label key={question.id} htmlFor={`${prefix}-${question.id}`}>
                <input id={`${prefix}-${question.id}`} type="checkbox" name="questionIds" value={question.id} defaultChecked={selectedIds.has(question.id)} />
                <span>{question.prompt} · {question.status === 'open' ? 'abierta' : 'resuelta'}</span>
              </label>
            ))}
          </fieldset>
        ) : <p className="empty-question-links">No hay preguntas para vincular.</p>}
        <p className="field-hint">Las preguntas resueltas siguen disponibles. Guardar una lista vacía elimina los vínculos de este requisito.</p>
        {error && <p ref={errorRef} className="error" role="alert" tabIndex={-1}>{error}</p>}
        <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar preguntas vinculadas'}</button>
      </form>
    </details>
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
  projectId: string;
  requirement: { id: number; priority: string | null; priorityRationale: string | null };
}) {
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/projects/${projectId}/requirements/${requirement.id}/priority`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ category: data.get('category'), rationale: data.get('rationale') }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'No se pudo guardar la prioridad.');
        return;
      }
      window.location.reload();
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
    }
  }

  const prefix = `requirement-${requirement.id}-priority`;
  return (
    <details className="priority-disclosure">
      <summary>Priorizar con MoSCoW</summary>
      <form className="priority-form" onSubmit={submit}>
        <label htmlFor={`${prefix}-category`}>Categoría de prioridad</label>
        <select id={`${prefix}-category`} name="category" required defaultValue={requirement.priority ?? ''}>
          <option value="" disabled>Elige una categoría</option>
          {priorityChoices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
        </select>
        <label htmlFor={`${prefix}-rationale`}>Justificación de esta prioridad</label>
        <textarea id={`${prefix}-rationale`} name="rationale" rows={3} required maxLength={2000} defaultValue={requirement.priorityRationale ?? ''} placeholder="¿Qué beneficio, costo o límite explica esta decisión?" />
        <p className="field-hint">La prioridad guía el alcance de esta entrega; no aprueba ni completa el borrador.</p>
        {error && <p ref={errorRef} className="error" role="alert" tabIndex={-1}>{error}</p>}
        <button className="primary-button" type="submit">Guardar prioridad</button>
      </form>
    </details>
  );
}
