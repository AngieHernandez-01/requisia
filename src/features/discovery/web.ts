import type {
  ApprovalStatus,
  DependencyRelation,
  DocumentVersionStatus,
  ProjectApprovalSignoff,
  ProjectDocumentVersion,
  ProjectGovernanceData,
  ProjectObjective,
  ProjectRisk,
  ProjectStakeholder,
  RequirementDependency,
  RequirementLifecycleState,
  RiskScale,
  StakeholderDecisionLevel,
} from './governance.ts';
import type {
  FlexiblePriorityData,
  Iso25010NfrCategory,
  PrioritizationMethod,
  ProjectCustomPrioritization,
  ProjectDomain,
  ProjectEnabledTools,
  ProjectExportStandard,
  ProjectGlossaryTerm,
  ProjectMethodology,
  WritingSyntax,
} from './templates.ts';

export interface ProjectFormInput {
  readonly name: string;
  readonly problem?: string;
  readonly affectedPeople?: readonly string[];
  readonly domain?: ProjectDomain;
  readonly methodology?: ProjectMethodology;
  readonly exportStandard?: ProjectExportStandard;
  readonly prioritizationMethod?: PrioritizationMethod;
  readonly customPrioritization?: ProjectCustomPrioritization | null;
  readonly writingSyntax?: WritingSyntax;
  readonly enabledTools?: ProjectEnabledTools;
  readonly includeStarterQuestions?: boolean;
}

export interface ProjectTemplateUpdateInput {
  readonly domain?: ProjectDomain;
  readonly methodology?: ProjectMethodology;
  readonly exportStandard?: ProjectExportStandard;
  readonly prioritizationMethod?: PrioritizationMethod;
  readonly customPrioritization?: ProjectCustomPrioritization | null;
  readonly writingSyntax?: WritingSyntax;
  readonly enabledTools?: ProjectEnabledTools;
}

export interface ProjectContextUpdateInput {
  readonly problem?: string | null;
  readonly affectedPeople?: readonly string[] | null;
  readonly assumptions?: readonly string[] | null;
  readonly constraints?: readonly string[] | null;
  readonly tags?: readonly string[] | null;
  readonly archived?: boolean;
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
export type NfrCategory = Iso25010NfrCategory;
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
  readonly category: RequirementPriorityCategory | null;
  readonly rationale: string;
  readonly priorityData: FlexiblePriorityData;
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

const nfrCategories: readonly NfrCategory[] = [
  'functional_suitability',
  'performance',
  'compatibility',
  'interaction',
  'usability',
  'reliability',
  'security',
  'maintainability',
  'flexibility',
  'safety',
];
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
const validDomains: readonly ProjectDomain[] = [
  'software',
  'architecture',
  'engineering',
  'design_3d',
  'games_media',
  'marketing_content',
  'events_production',
  'education_course',
  'health',
  'business',
  'academic',
  'personal',
  'custom',
];
const validMethodologies: readonly ProjectMethodology[] = ['predictive', 'scrum', 'kanban', 'hybrid', 'volere', 'technical', 'none'];
const validExportStandards: readonly ProjectExportStandard[] = ['iso29148', 'ieee830', 'agile', 'volere', 'technical_sheet', 'none'];
// Methods a requirement can be prioritized with; a project may also choose 'none' (no prioritization).
const validPrioritizationMethods: readonly PrioritizationMethod[] = [
  'moscow', 'rag', 'eisenhower', 'impact_effort', 'rice', 'wsjf', 'kano', 'expert_judgment', 'weighted_matrix', 'simple', 'custom',
];
const validProjectPrioritizationMethods: readonly PrioritizationMethod[] = [...validPrioritizationMethods, 'none'];
const validWritingSyntaxes: readonly WritingSyntax[] = ['free', 'ears', 'user_story'];

export function parseRequirementPriorityInput(value: unknown): RequirementPriorityInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos de prioridad no válidos');
  const input = value as Record<string, unknown>;
  if (typeof input.rationale !== 'string' || input.rationale.trim().length === 0 || input.rationale.trim().length > 2000) {
    throw new Error('La justificación debe tener entre 1 y 2000 caracteres');
  }
  const rationale = input.rationale.trim();
  const rawMethod = input.method === undefined || input.method === null || input.method === '' ? 'moscow' : input.method;
  if (typeof rawMethod !== 'string' || !validPrioritizationMethods.includes(rawMethod as PrioritizationMethod)) {
    throw new Error('El método de priorización no es válido');
  }
  const method = rawMethod as PrioritizationMethod;

  if (method === 'moscow') {
    const rawCat = input.category ?? input.value;
    if (typeof rawCat !== 'string' || !priorityCategories.includes(rawCat as RequirementPriorityCategory)) {
      throw new Error('La categoría de prioridad no es válida');
    }
    const category = rawCat as RequirementPriorityCategory;
    return {
      category,
      rationale,
      priorityData: { method: 'moscow', value: category, rationale },
    };
  }

  const rawValue = typeof input.value === 'string' ? input.value.trim() : '';
  if (!rawValue || rawValue.length > 120) {
    throw new Error('El valor de prioridad debe tener entre 1 y 120 caracteres');
  }
  const label = typeof input.label === 'string' && input.label.trim() ? input.label.trim().slice(0, 160) : undefined;
  let score: number | undefined;
  if (input.score !== undefined && input.score !== null) {
    if (typeof input.score !== 'number' || !Number.isFinite(input.score) || input.score < 0 || input.score > 1000000) {
      throw new Error('El puntaje de prioridad debe ser un número válido');
    }
    score = Math.round(input.score * 100) / 100;
  }
  let metrics: Record<string, number | string> | undefined;
  if (input.metrics !== undefined && input.metrics !== null) {
    if (typeof input.metrics !== 'object' || Array.isArray(input.metrics)) {
      throw new Error('Las métricas de prioridad no son válidas');
    }
    const entries = Object.entries(input.metrics as Record<string, unknown>);
    if (entries.length > 12) throw new Error('Las métricas de prioridad admiten hasta 12 campos');
    metrics = {};
    for (const [k, v] of entries) {
      if (typeof v === 'number' && Number.isFinite(v)) metrics[k.slice(0, 40)] = v;
      else if (typeof v === 'string' && v.trim().length <= 120) metrics[k.slice(0, 40)] = v.trim();
    }
  }

  return {
    category: null,
    rationale,
    priorityData: {
      method,
      value: rawValue,
      ...(label ? { label } : {}),
      ...(score !== undefined ? { score } : {}),
      ...(metrics && Object.keys(metrics).length ? { metrics } : {}),
      rationale,
    },
  };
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

function parseOptionalTemplateFields(input: Record<string, unknown>): ProjectTemplateUpdateInput {
  let domain: ProjectDomain | undefined;
  if (input.domain !== undefined && input.domain !== null && input.domain !== '') {
    if (typeof input.domain !== 'string' || !validDomains.includes(input.domain as ProjectDomain)) {
      throw new Error('El ámbito del proyecto no es válido');
    }
    domain = input.domain as ProjectDomain;
  }

  let methodology: ProjectMethodology | undefined;
  if (input.methodology !== undefined && input.methodology !== null && input.methodology !== '') {
    if (typeof input.methodology !== 'string' || !validMethodologies.includes(input.methodology as ProjectMethodology)) {
      throw new Error('La metodología del proyecto no es válida');
    }
    methodology = input.methodology as ProjectMethodology;
  }

  let exportStandard: ProjectExportStandard | undefined;
  if (input.exportStandard !== undefined && input.exportStandard !== null && input.exportStandard !== '') {
    if (typeof input.exportStandard !== 'string' || !validExportStandards.includes(input.exportStandard as ProjectExportStandard)) {
      throw new Error('El estándar de exportación no es válido');
    }
    exportStandard = input.exportStandard as ProjectExportStandard;
  }

  let prioritizationMethod: PrioritizationMethod | undefined;
  if (input.prioritizationMethod !== undefined && input.prioritizationMethod !== null && input.prioritizationMethod !== '') {
    if (typeof input.prioritizationMethod !== 'string' || !validProjectPrioritizationMethods.includes(input.prioritizationMethod as PrioritizationMethod)) {
      throw new Error('El método de priorización no es válido');
    }
    prioritizationMethod = input.prioritizationMethod as PrioritizationMethod;
  }

  let customPrioritization: ProjectCustomPrioritization | null | undefined;
  if (Object.hasOwn(input, 'customPrioritization')) {
    if (input.customPrioritization === null) {
      customPrioritization = null;
    } else if (typeof input.customPrioritization === 'object' && !Array.isArray(input.customPrioritization)) {
      const cp = input.customPrioritization as Record<string, unknown>;
      const cpName = typeof cp.name === 'string' ? cp.name.trim() : '';
      const cpDesc = typeof cp.description === 'string' ? cp.description.trim() : '';
      if (!cpName || cpName.length > 80) throw new Error('El nombre del método personalizado debe tener entre 1 y 80 caracteres');
      if (!cpDesc || cpDesc.length > 500) throw new Error('La explicación del método personalizado debe tener entre 1 y 500 caracteres');
      customPrioritization = { name: cpName, description: cpDesc };
    } else {
      throw new Error('La configuración del método personalizado no es válida');
    }
  }
  if (prioritizationMethod === 'custom' && !customPrioritization) {
    throw new Error('Explica el nombre y criterio de tu método de priorización personalizado');
  }

  let writingSyntax: WritingSyntax | undefined;
  if (input.writingSyntax !== undefined && input.writingSyntax !== null && input.writingSyntax !== '') {
    if (typeof input.writingSyntax !== 'string' || !validWritingSyntaxes.includes(input.writingSyntax as WritingSyntax)) {
      throw new Error('La sintaxis de redacción no es válida');
    }
    writingSyntax = input.writingSyntax as WritingSyntax;
  }

  let enabledTools: ProjectEnabledTools | undefined;
  if (input.enabledTools !== undefined && input.enabledTools !== null) {
    if (typeof input.enabledTools !== 'object' || Array.isArray(input.enabledTools)) {
      throw new Error('Las herramientas del proyecto no son válidas');
    }
    const raw = input.enabledTools as Record<string, unknown>;
    enabledTools = {
      attachments: typeof raw.attachments === 'boolean' ? raw.attachments : true,
      measurements: typeof raw.measurements === 'boolean' ? raw.measurements : true,
      checklist: typeof raw.checklist === 'boolean' ? raw.checklist : true,
      customTables: typeof raw.customTables === 'boolean' ? raw.customTables : true,
      nfrIso25010: typeof raw.nfrIso25010 === 'boolean' ? raw.nfrIso25010 : true,
      glossary: typeof raw.glossary === 'boolean' ? raw.glossary : true,
      assumptionsConstraints: typeof raw.assumptionsConstraints === 'boolean' ? raw.assumptionsConstraints : true,
    };
  }

  return {
    ...(domain ? { domain } : {}),
    ...(methodology ? { methodology } : {}),
    ...(exportStandard ? { exportStandard } : {}),
    ...(prioritizationMethod ? { prioritizationMethod } : {}),
    ...(customPrioritization !== undefined ? { customPrioritization } : {}),
    ...(writingSyntax ? { writingSyntax } : {}),
    ...(enabledTools ? { enabledTools } : {}),
  };
}

export function parseProjectTemplateUpdateInput(value: unknown): ProjectTemplateUpdateInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos de plantilla no válidos');
  const parsed = parseOptionalTemplateFields(value as Record<string, unknown>);
  if (Object.keys(parsed).length === 0) throw new Error('Incluye al menos una opción de plantilla para actualizar');
  return parsed;
}

export function parseProjectGlossaryInput(value: unknown): ProjectGlossaryTerm[] | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Datos del glosario no válidos');
  const rawTerms = (value as Record<string, unknown>).terms;
  if (rawTerms === null) return null;
  if (!Array.isArray(rawTerms) || rawTerms.length > 100) {
    throw new Error('El glosario admite hasta 100 términos');
  }
  const parsed = rawTerms.map((entry, index) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error('Término del glosario no válido');
    const row = entry as Record<string, unknown>;
    const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim().slice(0, 64) : `term-${index + 1}`;
    const term = typeof row.term === 'string' ? row.term.trim() : '';
    const definition = typeof row.definition === 'string' ? row.definition.trim() : '';
    if (!term || term.length > 120) throw new Error('Cada término del glosario debe tener entre 1 y 120 caracteres');
    if (!definition || definition.length > 1000) throw new Error('Cada definición del glosario debe tener entre 1 y 1000 caracteres');
    return { id, term, definition };
  });
  return parsed.length ? parsed : null;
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
  const templateFields = parseOptionalTemplateFields(input);
  let includeStarterQuestions: boolean | undefined;
  if (input.includeStarterQuestions !== undefined) {
    if (typeof input.includeStarterQuestions !== 'boolean') {
      throw new Error('La opción de preguntas guía no es válida');
    }
    if (input.includeStarterQuestions) includeStarterQuestions = true;
  }
  return {
    name: input.name.trim(),
    ...(problem ? { problem } : {}),
    ...(affectedPeople ? { affectedPeople } : {}),
    ...templateFields,
    ...(includeStarterQuestions ? { includeStarterQuestions } : {}),
  };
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
  const hasTags = Object.hasOwn(input, 'tags');
  const hasArchived = Object.hasOwn(input, 'archived');
  if (!hasProblem && !hasAffectedPeople && !hasAssumptions && !hasConstraints && !hasTags && !hasArchived) {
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

  let tags: string[] | null | undefined;
  if (hasTags) {
    if (input.tags === null) tags = null;
    else if (!Array.isArray(input.tags)) {
      throw new Error('Las etiquetas deben ser una lista de texto');
    } else {
      const seen = new Set<string>();
      const cleaned: string[] = [];
      for (const raw of input.tags) {
        if (typeof raw !== 'string') throw new Error('Cada etiqueta debe ser texto');
        const trimmed = raw.trim();
        if (!trimmed) continue;
        if (trimmed.length > 40) throw new Error('Cada etiqueta debe tener 40 caracteres o menos');
        const key = trimmed.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          cleaned.push(trimmed);
        }
      }
      if (cleaned.length > 15) throw new Error('Se permiten hasta 15 etiquetas por proyecto');
      tags = cleaned.length ? cleaned : null;
    }
  }

  let archived: boolean | undefined;
  if (hasArchived) {
    if (typeof input.archived !== 'boolean') throw new Error('El estado de archivo debe ser verdadero o falso');
    archived = input.archived;
  }

  return {
    ...(hasProblem ? { problem: problem ?? null } : {}),
    ...(hasAffectedPeople ? { affectedPeople: affectedPeople ?? null } : {}),
    ...(hasAssumptions ? { assumptions: assumptions ?? null } : {}),
    ...(hasConstraints ? { constraints: constraints ?? null } : {}),
    ...(hasTags ? { tags: tags ?? null } : {}),
    ...(hasArchived ? { archived } : {}),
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

export function attachmentIdFromRoute(value: string | undefined): string {
  if (value === undefined || !uuidPattern.test(value)) throw new Error('ID de archivo adjunto no válido');
  return value.toLowerCase();
}

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/csv',
  'text/plain',
]);

export function isImageMimeType(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

export interface RequirementMeasurementInput {
  readonly label: string;
  readonly value: string;
  readonly unit: string;
}

export interface RequirementChecklistItemInput {
  readonly id: string;
  readonly text: string;
  readonly checked: boolean;
}

export interface RequirementCustomTableInput {
  readonly id: string;
  readonly title: string;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface RequirementBlocksInput {
  readonly measurements?: readonly RequirementMeasurementInput[] | null;
  readonly checklist?: readonly RequirementChecklistItemInput[] | null;
  readonly customTables?: readonly RequirementCustomTableInput[] | null;
}

export function parseRequirementBlocksInput(value: unknown): RequirementBlocksInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos de bloques del requisito no válidos');
  }
  const input = value as Record<string, unknown>;
  const hasMeasurements = Object.hasOwn(input, 'measurements');
  const hasChecklist = Object.hasOwn(input, 'checklist');
  const hasTables = Object.hasOwn(input, 'customTables');
  if (!hasMeasurements && !hasChecklist && !hasTables) {
    throw new Error('Incluye al menos un bloque para actualizar');
  }

  let measurements: RequirementMeasurementInput[] | null | undefined;
  if (hasMeasurements) {
    if (input.measurements === null) measurements = null;
    else if (!Array.isArray(input.measurements) || input.measurements.length > 30) {
      throw new Error('Las medidas deben incluir hasta 30 filas');
    } else {
      const parsed = input.measurements.map((item) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Fila de medida no válida');
        const row = item as Record<string, unknown>;
        const label = typeof row.label === 'string' ? row.label.trim() : '';
        const val = typeof row.value === 'string' ? row.value.trim() : '';
        const unit = typeof row.unit === 'string' ? row.unit.trim() : '';
        if (!label || label.length > 120 || !val || val.length > 120 || unit.length > 40) {
          throw new Error('Cada medida requiere parámetro y valor (hasta 120 caracteres) y unidad opcional (hasta 40)');
        }
        return { label, value: val, unit };
      });
      measurements = parsed.length ? parsed : null;
    }
  }

  let checklist: RequirementChecklistItemInput[] | null | undefined;
  if (hasChecklist) {
    if (input.checklist === null) checklist = null;
    else if (!Array.isArray(input.checklist) || input.checklist.length > 40) {
      throw new Error('El checklist debe incluir hasta 40 ítems');
    } else {
      const parsed = input.checklist.map((item, index) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Ítem de checklist no válido');
        const row = item as Record<string, unknown>;
        const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim().slice(0, 64) : `chk-${index + 1}`;
        const text = typeof row.text === 'string' ? row.text.trim() : '';
        if (!text || text.length > 300 || typeof row.checked !== 'boolean') {
          throw new Error('Cada ítem del checklist requiere texto (1-300 caracteres) y estado marcado/desmarcado');
        }
        return { id, text, checked: row.checked };
      });
      checklist = parsed.length ? parsed : null;
    }
  }

  let customTables: RequirementCustomTableInput[] | null | undefined;
  if (hasTables) {
    if (input.customTables === null) customTables = null;
    else if (!Array.isArray(input.customTables) || input.customTables.length > 5) {
      throw new Error('Se permiten hasta 5 tablas personalizadas por requisito');
    } else {
      const parsed = input.customTables.map((item, index) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Tabla personalizada no válida');
        const table = item as Record<string, unknown>;
        const id = typeof table.id === 'string' && table.id.trim() ? table.id.trim().slice(0, 64) : `tbl-${index + 1}`;
        const title = typeof table.title === 'string' ? table.title.trim() : '';
        if (!title || title.length > 140) throw new Error('Cada tabla requiere un título de 1 a 140 caracteres');
        if (!Array.isArray(table.columns) || table.columns.length < 1 || table.columns.length > 10) {
          throw new Error('Cada tabla debe tener entre 1 y 10 columnas');
        }
        const columns = table.columns.map((col) => {
          const text = typeof col === 'string' ? col.trim() : '';
          if (!text || text.length > 80) throw new Error('Cada encabezado de columna debe tener entre 1 y 80 caracteres');
          return text;
        });
        if (!Array.isArray(table.rows) || table.rows.length > 30) {
          throw new Error('Cada tabla admite hasta 30 filas');
        }
        const rows = table.rows.map((rawRow) => {
          if (!Array.isArray(rawRow) || rawRow.length !== columns.length) {
            throw new Error('Cada fila debe coincidir con el número de columnas de la tabla');
          }
          return rawRow.map((cell) => {
            if (typeof cell !== 'string' || cell.length > 300) {
              throw new Error('Cada celda debe ser texto de hasta 300 caracteres');
            }
            return cell.trim();
          });
        });
        return { id, title, columns, rows };
      });
      customTables = parsed.length ? parsed : null;
    }
  }

  return {
    ...(hasMeasurements ? { measurements: measurements ?? null } : {}),
    ...(hasChecklist ? { checklist: checklist ?? null } : {}),
    ...(hasTables ? { customTables: customTables ?? null } : {}),
  };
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

const validRiskScales: readonly RiskScale[] = ['low', 'medium', 'high'];
const validStakeholderLevels: readonly StakeholderDecisionLevel[] = ['approver', 'key_user', 'technical', 'consulted', 'informed'];
const validVersionStatuses: readonly DocumentVersionStatus[] = ['draft', 'in_review', 'approved'];
const validApprovalStatuses: readonly ApprovalStatus[] = ['pending', 'approved', 'rejected'];
const validLifecycleStates: readonly RequirementLifecycleState[] = ['draft', 'in_review', 'approved', 'implemented', 'verified'];
const validDependencyRelations: readonly DependencyRelation[] = ['depends_on', 'conflicts_with', 'relates_to'];

export interface RequirementGovernanceInput {
  readonly lifecycleState?: RequirementLifecycleState;
  readonly objectiveId?: string | null;
  readonly dependencies?: readonly RequirementDependency[] | null;
}

export function parseProjectGovernanceInput(value: unknown): ProjectGovernanceData {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos de gobernanza no válidos');
  }
  const input = value as Record<string, unknown>;
  const patch: Record<string, unknown> = {};

  if (Object.hasOwn(input, 'generalObjective')) {
    if (input.generalObjective === null || input.generalObjective === '') {
      patch.generalObjective = null;
    } else if (typeof input.generalObjective === 'string' && input.generalObjective.trim().length <= 2000) {
      patch.generalObjective = input.generalObjective.trim() || null;
    } else {
      throw new Error('El objetivo general debe tener hasta 2000 caracteres');
    }
  }

  if (Object.hasOwn(input, 'objectives')) {
    if (!Array.isArray(input.objectives) || input.objectives.length > 30) {
      throw new Error('Los objetivos específicos admiten hasta 30 elementos');
    }
    patch.objectives = input.objectives.map((item, idx): ProjectObjective => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Objetivo no válido');
      const row = item as Record<string, unknown>;
      const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim().slice(0, 64) : `obj-${idx + 1}`;
      const code = typeof row.code === 'string' && row.code.trim() ? row.code.trim().slice(0, 20) : `OBJ-${idx + 1}`;
      const title = typeof row.title === 'string' ? row.title.trim() : '';
      if (!title || title.length > 300) throw new Error('Cada objetivo específico debe tener entre 1 y 300 caracteres');
      const description = typeof row.description === 'string' && row.description.trim()
        ? row.description.trim().slice(0, 1000)
        : undefined;
      return { id, code, title, ...(description ? { description } : {}) };
    });
  }

  if (Object.hasOwn(input, 'inScope')) {
    patch.inScope = parseNullableStringList(input.inScope, 'Dentro de alcance', 240) ?? [];
  }

  if (Object.hasOwn(input, 'outOfScope')) {
    patch.outOfScope = parseNullableStringList(input.outOfScope, 'Fuera de alcance', 240) ?? [];
  }

  if (Object.hasOwn(input, 'definitionOfDone')) {
    patch.definitionOfDone = parseNullableStringList(input.definitionOfDone, 'Definition of Done', 240) ?? [];
  }

  if (Object.hasOwn(input, 'risks')) {
    if (!Array.isArray(input.risks) || input.risks.length > 40) {
      throw new Error('La matriz de riesgos admite hasta 40 riesgos');
    }
    patch.risks = input.risks.map((item, idx): ProjectRisk => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Riesgo no válido');
      const row = item as Record<string, unknown>;
      const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim().slice(0, 64) : `risk-${idx + 1}`;
      const title = typeof row.title === 'string' ? row.title.trim() : '';
      const mitigation = typeof row.mitigation === 'string' ? row.mitigation.trim() : '';
      if (!title || title.length > 240) throw new Error('Cada riesgo debe tener un título de 1 a 240 caracteres');
      if (!mitigation || mitigation.length > 600) throw new Error('Cada riesgo requiere un plan de mitigación (1 a 600 caracteres)');
      if (typeof row.probability !== 'string' || !validRiskScales.includes(row.probability as RiskScale)) {
        throw new Error('La probabilidad del riesgo debe ser baja, media o alta');
      }
      if (typeof row.impact !== 'string' || !validRiskScales.includes(row.impact as RiskScale)) {
        throw new Error('El impacto del riesgo debe ser bajo, medio o alto');
      }
      const owner = typeof row.owner === 'string' && row.owner.trim() ? row.owner.trim().slice(0, 120) : undefined;
      return {
        id,
        title,
        probability: row.probability as RiskScale,
        impact: row.impact as RiskScale,
        mitigation,
        ...(owner ? { owner } : {}),
      };
    });
  }

  if (Object.hasOwn(input, 'stakeholders')) {
    if (!Array.isArray(input.stakeholders) || input.stakeholders.length > 40) {
      throw new Error('La matriz de stakeholders admite hasta 40 interesados');
    }
    patch.stakeholders = input.stakeholders.map((item, idx): ProjectStakeholder => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Stakeholder no válido');
      const row = item as Record<string, unknown>;
      const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim().slice(0, 64) : `stk-${idx + 1}`;
      const name = typeof row.name === 'string' ? row.name.trim() : '';
      const role = typeof row.role === 'string' ? row.role.trim() : '';
      if (!name || name.length > 120) throw new Error('Cada stakeholder requiere nombre (1 a 120 caracteres)');
      if (role.length > 120) throw new Error('El rol del stakeholder admite hasta 120 caracteres');
      if (typeof row.decisionLevel !== 'string' || !validStakeholderLevels.includes(row.decisionLevel as StakeholderDecisionLevel)) {
        throw new Error('El nivel de decisión del stakeholder no es válido');
      }
      const interest = typeof row.interest === 'string' && row.interest.trim() ? row.interest.trim().slice(0, 300) : undefined;
      return { id, name, role, decisionLevel: row.decisionLevel as StakeholderDecisionLevel, ...(interest ? { interest } : {}) };
    });
  }

  if (Object.hasOwn(input, 'versions')) {
    if (!Array.isArray(input.versions) || input.versions.length > 30) {
      throw new Error('El control de versiones admite hasta 30 entradas');
    }
    patch.versions = input.versions.map((item, idx): ProjectDocumentVersion => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Versión no válida');
      const row = item as Record<string, unknown>;
      const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim().slice(0, 64) : `ver-${idx + 1}`;
      const version = typeof row.version === 'string' ? row.version.trim() : '';
      const date = typeof row.date === 'string' ? row.date.trim() : '';
      const author = typeof row.author === 'string' ? row.author.trim() : '';
      const summary = typeof row.summary === 'string' ? row.summary.trim() : '';
      if (!version || version.length > 30) throw new Error('Cada versión requiere código (ej. v1.0)');
      if (!date || date.length > 30) throw new Error('Cada versión requiere fecha');
      if (!author || author.length > 120) throw new Error('Cada versión requiere autor');
      if (!summary || summary.length > 500) throw new Error('Cada versión requiere resumen de cambios');
      if (typeof row.status !== 'string' || !validVersionStatuses.includes(row.status as DocumentVersionStatus)) {
        throw new Error('El estado de la versión no es válido');
      }
      return { id, version, date, author, summary, status: row.status as DocumentVersionStatus };
    });
  }

  if (Object.hasOwn(input, 'signoffs')) {
    if (!Array.isArray(input.signoffs) || input.signoffs.length > 20) {
      throw new Error('La tabla de aprobaciones admite hasta 20 firmantes');
    }
    patch.signoffs = input.signoffs.map((item, idx): ProjectApprovalSignoff => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Firmante no válido');
      const row = item as Record<string, unknown>;
      const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim().slice(0, 64) : `sig-${idx + 1}`;
      const name = typeof row.name === 'string' ? row.name.trim() : '';
      const role = typeof row.role === 'string' ? row.role.trim() : '';
      if (!name || name.length > 120) throw new Error('Cada aprobador requiere nombre');
      if (!role || role.length > 120) throw new Error('Cada aprobador requiere rol');
      if (typeof row.status !== 'string' || !validApprovalStatuses.includes(row.status as ApprovalStatus)) {
        throw new Error('El estado de aprobación no es válido');
      }
      const date = typeof row.date === 'string' && row.date.trim() ? row.date.trim().slice(0, 30) : undefined;
      return { id, name, role, status: row.status as ApprovalStatus, ...(date ? { date } : {}) };
    });
  }

  if (Object.keys(patch).length === 0) {
    throw new Error('Incluye al menos una sección de gobernanza para guardar');
  }
  return patch as ProjectGovernanceData;
}

export function parseRequirementGovernanceInput(value: unknown): RequirementGovernanceInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Datos de ciclo y dependencias no válidos');
  }
  const input = value as Record<string, unknown>;
  const hasLifecycle = Object.hasOwn(input, 'lifecycleState');
  const hasObjective = Object.hasOwn(input, 'objectiveId');
  const hasDeps = Object.hasOwn(input, 'dependencies');
  if (!hasLifecycle && !hasObjective && !hasDeps) {
    throw new Error('Incluye al menos un campo de ciclo, objetivo o dependencia');
  }

  let lifecycleState: RequirementLifecycleState | undefined;
  if (hasLifecycle) {
    if (typeof input.lifecycleState !== 'string' || !validLifecycleStates.includes(input.lifecycleState as RequirementLifecycleState)) {
      throw new Error('El estado del ciclo de vida no es válido');
    }
    lifecycleState = input.lifecycleState as RequirementLifecycleState;
  }

  let objectiveId: string | null | undefined;
  if (hasObjective) {
    if (input.objectiveId === null || input.objectiveId === '') objectiveId = null;
    else if (typeof input.objectiveId === 'string' && input.objectiveId.trim().length <= 64) {
      objectiveId = input.objectiveId.trim();
    } else {
      throw new Error('El ID de objetivo no es válido');
    }
  }

  let dependencies: RequirementDependency[] | null | undefined;
  if (hasDeps) {
    if (input.dependencies === null) dependencies = null;
    else if (!Array.isArray(input.dependencies) || input.dependencies.length > 20) {
      throw new Error('Un requisito admite hasta 20 dependencias');
    } else {
      const seen = new Set<string>();
      const parsed = input.dependencies.map((item): RequirementDependency => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Dependencia no válida');
        const row = item as Record<string, unknown>;
        const target = Number(row.targetRequirementId);
        if (!Number.isSafeInteger(target) || target <= 0 || target > 2147483647) {
          throw new Error('El requisito destino de la dependencia no es válido');
        }
        if (typeof row.relation !== 'string' || !validDependencyRelations.includes(row.relation as DependencyRelation)) {
          throw new Error('El tipo de relación debe ser depende de, conflicto con o complementa a');
        }
        const key = `${target}:${row.relation}`;
        if (seen.has(key)) throw new Error('No repitas la misma dependencia en el requisito');
        seen.add(key);
        const note = typeof row.note === 'string' && row.note.trim() ? row.note.trim().slice(0, 240) : undefined;
        return { targetRequirementId: target, relation: row.relation as DependencyRelation, ...(note ? { note } : {}) };
      });
      dependencies = parsed.length ? parsed : null;
    }
  }

  return {
    ...(hasLifecycle ? { lifecycleState } : {}),
    ...(hasObjective ? { objectiveId: objectiveId ?? null } : {}),
    ...(hasDeps ? { dependencies: dependencies ?? null } : {}),
  };
}
