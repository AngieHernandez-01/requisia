export interface ProjectFormInput {
  readonly name: string;
  readonly problem?: string;
  readonly affectedPeople?: readonly string[];
}

export interface ProjectContextUpdateInput {
  readonly problem?: string | null;
  readonly affectedPeople?: readonly string[] | null;
  readonly assumptions?: readonly string[] | null;
  readonly constraints?: readonly string[] | null;
}

export interface ProjectSourceInput {
  readonly title: string;
  readonly url: string;
}

export interface ProjectNoteInput {
  readonly body: string;
  readonly sourceId?: string;
  readonly questionId?: string;
}

export type RequirementKind = 'functional' | 'non_functional';
export type NfrCategory = 'performance' | 'security' | 'usability' | 'reliability' | 'maintainability' | 'compatibility';
export type VerificationMethod = 'test' | 'inspection' | 'demonstration' | 'analysis';

export interface RequirementInput {
  readonly statement: string;
  readonly kind: RequirementKind;
  readonly nfrCategory?: NfrCategory;
  readonly verificationMethod?: VerificationMethod;
  readonly sourceId?: string;
  readonly acceptanceCriterion?: string;
  readonly meaningChanged: boolean;
}

export type CriterionReviewState = 'not_requested' | 'pending' | 'reviewed';
export interface CriterionReviewSnapshot {
  readonly state: CriterionReviewState;
  readonly revision: number;
}

export type RequirementPriorityCategory = 'must' | 'should' | 'could' | 'wont';
export interface RequirementPriorityInput {
  readonly category: RequirementPriorityCategory;
  readonly rationale: string;
}

export interface RequirementQuestionLinksInput {
  readonly questionIds: readonly string[];
}

export interface QuestionResolutionInput {
  readonly answer: string;
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function projectIdFromRoute(value: string | undefined): string {
  if (value === undefined || !uuidPattern.test(value)) {
    throw new Error('ID de proyecto no válido');
  }
  return value.toLowerCase();
}

export function requirementIdFromRoute(value: string | undefined): number {
  if (value === undefined || !/^[1-9]\d*$/.test(value)) throw new Error('ID de requisito no válido');
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id > 2147483647) throw new Error('ID de requisito no válido');
  return id;
}

const nfrCategories: readonly NfrCategory[] = ['performance', 'security', 'usability', 'reliability', 'maintainability', 'compatibility'];
const verificationMethods: readonly VerificationMethod[] = ['test', 'inspection', 'demonstration', 'analysis'];

export function parseRequirementInput(value: unknown): RequirementInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos del requisito no válidos');
  const input = value as Record<string, unknown>;
  if (typeof input.statement !== 'string' || input.statement.trim().length === 0 || input.statement.trim().length > 5000) {
    throw new Error('El requisito debe tener entre 1 y 5000 caracteres');
  }
  const sourceId = parseOptionalReferenceId(input.sourceId, 'fuente');
  const criterion = input.acceptanceCriterion;
  if (criterion !== undefined && criterion !== null && criterion !== '' &&
    (typeof criterion !== 'string' || criterion.trim().length === 0 || criterion.trim().length > 5000)) {
    throw new Error('El criterio de aceptación debe tener hasta 5000 caracteres');
  }
  const acceptanceCriterion = typeof criterion === 'string' && criterion.trim() ? criterion.trim() : undefined;
  const rawKind = input.kind === undefined || input.kind === null || input.kind === '' ? 'functional' : input.kind;
  if (rawKind !== 'functional' && rawKind !== 'non_functional') {
    throw new Error('El tipo de requisito debe ser funcional o no funcional');
  }
  const rawNfr = input.nfrCategory === undefined || input.nfrCategory === null || input.nfrCategory === '' ? undefined : input.nfrCategory;
  if (rawNfr !== undefined && (typeof rawNfr !== 'string' || !nfrCategories.includes(rawNfr as NfrCategory))) {
    throw new Error('La categoría de requisito no funcional no es válida');
  }
  const nfrCategory = rawKind === 'non_functional' ? (rawNfr as NfrCategory | undefined) : undefined;
  const rawVerification = input.verificationMethod === undefined || input.verificationMethod === null || input.verificationMethod === ''
    ? undefined
    : input.verificationMethod;
  if (rawVerification !== undefined && (typeof rawVerification !== 'string' || !verificationMethods.includes(rawVerification as VerificationMethod))) {
    throw new Error('El método de verificación debe ser prueba, inspección, demostración o análisis');
  }
  const meaningChanged = input.meaningChanged === undefined ? false : input.meaningChanged;
  if (typeof meaningChanged !== 'boolean') throw new Error('La declaración de cambio de significado no es válida');
  return {
    statement: input.statement.trim(),
    kind: rawKind,
    ...(nfrCategory ? { nfrCategory } : {}),
    ...(rawVerification ? { verificationMethod: rawVerification as VerificationMethod } : {}),
    ...(sourceId ? { sourceId } : {}),
    ...(acceptanceCriterion ? { acceptanceCriterion } : {}),
    meaningChanged,
  };
}

export function transitionCriterionReview(
  current: CriterionReviewSnapshot,
  previousCriterion: string | null | undefined,
  nextCriterion: string | undefined,
  meaningChanged: boolean,
): CriterionReviewSnapshot {
  const hasCriterion = Boolean(nextCriterion?.trim());
  const criterionChanged = (previousCriterion?.trim() || undefined) !== (nextCriterion?.trim() || undefined);
  if (!hasCriterion) {
    return {
      state: 'not_requested',
      revision: current.revision + (current.state === 'pending' || current.state === 'reviewed' ? 1 : 0),
    };
  }
  if (meaningChanged) return { state: 'pending', revision: current.revision + 1 };
  if (current.state === 'pending' && criterionChanged) return { state: 'pending', revision: current.revision + 1 };
  if (current.state === 'reviewed' && criterionChanged) return { state: 'not_requested', revision: current.revision + 1 };
  return current;
}

export function parseCriterionReviewInput(value: unknown): { revision: number } {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos de revisión no válidos');
  const revision = (value as Record<string, unknown>).revision;
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) throw new Error('La revisión debe ser un entero no negativo');
  return { revision };
}

const priorityCategories: readonly RequirementPriorityCategory[] = ['must', 'should', 'could', 'wont'];

export function parseRequirementPriorityInput(value: unknown): RequirementPriorityInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos de prioridad no válidos');
  const input = value as Record<string, unknown>;
  if (typeof input.category !== 'string' || !priorityCategories.includes(input.category as RequirementPriorityCategory)) {
    throw new Error('La categoría de prioridad no es válida');
  }
  if (typeof input.rationale !== 'string' || input.rationale.trim().length === 0 || input.rationale.trim().length > 2000) {
    throw new Error('La justificación debe tener entre 1 y 2000 caracteres');
  }
  return { category: input.category as RequirementPriorityCategory, rationale: input.rationale.trim() };
}

export function parseRequirementQuestionLinksInput(value: unknown): RequirementQuestionLinksInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos de preguntas no válidos');
  const questionIds = (value as Record<string, unknown>).questionIds;
  if (!Array.isArray(questionIds) || questionIds.length > 50 || questionIds.some((id) => typeof id !== 'string' || !uuidPattern.test(id))) {
    throw new Error('La selección debe incluir hasta 50 preguntas válidas');
  }
  const normalized = questionIds.map((id: string) => id.toLowerCase());
  if (new Set(normalized).size !== normalized.length) throw new Error('La selección no puede repetir preguntas');
  return { questionIds: normalized };
}

export function parseProjectNoteInput(value: unknown): ProjectNoteInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos de la nota no válidos');
  const input = value as Record<string, unknown>;
  if (typeof input.body !== 'string' || input.body.trim().length === 0 || input.body.trim().length > 5000) {
    throw new Error('La nota debe tener entre 1 y 5000 caracteres');
  }
  const sourceId = parseOptionalReferenceId(input.sourceId, 'fuente');
  const questionId = parseOptionalReferenceId(input.questionId, 'pregunta');
  return {
    body: input.body.trim(),
    ...(sourceId ? { sourceId } : {}),
    ...(questionId ? { questionId } : {}),
  };
}

function parseOptionalReferenceId(value: unknown, label: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || !uuidPattern.test(value)) throw new Error(`El ID de ${label} no es válido`);
  return value.toLowerCase();
}

export function parseProjectInput(value: unknown): ProjectFormInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos del proyecto no válidos');
  const input = value as Record<string, unknown>;
  if (typeof input.name !== 'string' || input.name.trim().length === 0 || input.name.trim().length > 120) {
    throw new Error('El nombre del proyecto debe tener entre 1 y 120 caracteres');
  }
  if (input.problem !== undefined && typeof input.problem !== 'string') throw new Error('El problema debe ser texto');
  const problem = typeof input.problem === 'string' ? input.problem.trim() : '';
  if (problem.length > 2000) throw new Error('El problema debe tener 2000 caracteres o menos');
  let affectedPeople: string[] | undefined;
  if (input.affectedPeople !== undefined) {
    if (!Array.isArray(input.affectedPeople) || input.affectedPeople.length > 20 ||
      input.affectedPeople.some((person) => typeof person !== 'string' || person.trim().length === 0 || person.trim().length > 120)) {
      throw new Error('Las personas afectadas deben incluir hasta 20 entradas no vacías de 120 caracteres o menos');
    }
    const people = input.affectedPeople.map((person: string) => person.trim());
    if (people.length) affectedPeople = people;
  }
  return { name: input.name.trim(), ...(problem ? { problem } : {}), ...(affectedPeople ? { affectedPeople } : {}) };
}

export function parseProjectNameInput(value: unknown): { name: string } {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos del proyecto no válidos');
  }
  const name = (value as Record<string, unknown>).name;
  if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 120) {
    throw new Error('El nombre del proyecto debe tener entre 1 y 120 caracteres');
  }
  return { name: name.trim() };
}

function parseNullableStringList(value: unknown, label: string, maxLength: number): string[] | null {
  if (value === null) return null;
  if (!Array.isArray(value) || value.length > 20 || value.some((entry) =>
    typeof entry !== 'string' || entry.trim().length === 0 || entry.trim().length > maxLength)) {
    throw new Error(`${label} debe incluir hasta 20 entradas no vacías de ${maxLength} caracteres o menos`);
  }
  return value.length ? value.map((entry: string) => entry.trim()) : null;
}

export function parseProjectContextUpdateInput(value: unknown): ProjectContextUpdateInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos del contexto no válidos');
  const input = value as Record<string, unknown>;
  const hasProblem = Object.hasOwn(input, 'problem');
  const hasAffectedPeople = Object.hasOwn(input, 'affectedPeople');
  const hasAssumptions = Object.hasOwn(input, 'assumptions');
  const hasConstraints = Object.hasOwn(input, 'constraints');
  if (!hasProblem && !hasAffectedPeople && !hasAssumptions && !hasConstraints) {
    throw new Error('Incluye al menos un campo de contexto para actualizar');
  }

  let problem: string | null | undefined;
  if (hasProblem) {
    if (input.problem !== null && typeof input.problem !== 'string') throw new Error('El problema debe ser texto');
    const trimmed = typeof input.problem === 'string' ? input.problem.trim() : '';
    if (trimmed.length > 2000) throw new Error('El problema debe tener 2000 caracteres o menos');
    problem = trimmed || null;
  }

  let affectedPeople: string[] | null | undefined;
  if (hasAffectedPeople) {
    if (input.affectedPeople === null) affectedPeople = null;
    else {
      const people = input.affectedPeople;
      if (!Array.isArray(people) || people.length > 20 || people.some((person) =>
        typeof person !== 'string' || person.trim().length === 0 || person.trim().length > 120)) {
        throw new Error('Las personas afectadas deben incluir hasta 20 entradas no vacías de 120 caracteres o menos');
      }
      affectedPeople = people.length ? people.map((person: string) => person.trim()) : null;
    }
  }

  const assumptions = hasAssumptions ? parseNullableStringList(input.assumptions, 'Los supuestos', 240) : undefined;
  const constraints = hasConstraints ? parseNullableStringList(input.constraints, 'Las restricciones', 240) : undefined;

  return {
    ...(hasProblem ? { problem: problem ?? null } : {}),
    ...(hasAffectedPeople ? { affectedPeople: affectedPeople ?? null } : {}),
    ...(hasAssumptions ? { assumptions: assumptions ?? null } : {}),
    ...(hasConstraints ? { constraints: constraints ?? null } : {}),
  };
}

export function parseQuestionInput(value: unknown): { prompt: string } {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos de la pregunta no válidos');
  const prompt = (value as Record<string, unknown>).prompt;
  if (typeof prompt !== 'string' || prompt.trim().length === 0 || prompt.trim().length > 1000) {
    throw new Error('La pregunta debe tener entre 1 y 1000 caracteres');
  }
  return { prompt: prompt.trim() };
}

export function parseQuestionResolutionInput(value: unknown): QuestionResolutionInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos de la respuesta no válidos');
  const answer = (value as Record<string, unknown>).answer;
  if (typeof answer !== 'string' || answer.trim().length === 0 || answer.trim().length > 5000) {
    throw new Error('La respuesta debe tener entre 1 y 5000 caracteres');
  }
  return { answer: answer.trim() };
}

export function questionIdFromRoute(value: string | undefined): string {
  if (value === undefined || !uuidPattern.test(value)) throw new Error('ID de pregunta no válido');
  return value.toLowerCase();
}

export function sourceIdFromRoute(value: string | undefined): string {
  if (value === undefined || !uuidPattern.test(value)) throw new Error('ID de fuente no válido');
  return value.toLowerCase();
}

export function noteIdFromRoute(value: string | undefined): string {
  if (value === undefined || !uuidPattern.test(value)) throw new Error('ID de nota no válido');
  return value.toLowerCase();
}

export function parseProjectSourceInput(value: unknown): ProjectSourceInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos de la fuente no válidos');
  const input = value as Record<string, unknown>;
  if (typeof input.title !== 'string' || input.title.trim().length === 0 || input.title.trim().length > 160) {
    throw new Error('El título de la fuente debe tener entre 1 y 160 caracteres');
  }
  if (typeof input.url !== 'string' || input.url.trim().length === 0 || input.url.trim().length > 2048) {
    throw new Error('La URL de la fuente debe tener entre 1 y 2048 caracteres');
  }
  let parsed: URL;
  try {
    parsed = new URL(input.url.trim());
  } catch {
    throw new Error('La URL debe ser una dirección HTTP o HTTPS válida');
  }
  const authority = input.url.trim().match(/^https?:\/\/([^/?#]*)/i)?.[1] ?? '';
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || authority.includes('@')) {
    throw new Error('La URL debe ser una dirección HTTP o HTTPS válida y no incluir credenciales');
  }
  return { title: input.title.trim(), url: parsed.href };
}
