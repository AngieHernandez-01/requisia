import type { CriterionReviewState, RequirementKind, RequirementPriorityCategory } from './web.ts';

export function displayRequirementId(id: number): string {
  return `REQ-${String(id).padStart(3, '0')}`;
}

export function requirementKindLabel(kind: RequirementKind): string {
  return kind === 'non_functional' ? 'No funcional (NFR)' : 'Funcional (FR)';
}

export function requirementKindShortLabel(kind: RequirementKind): string {
  return kind === 'non_functional' ? 'NFR' : 'FR';
}

export function requirementCompletenessLabel(input: { hasSource: boolean; hasCriterion: boolean }): string {
  const missing = [
    ...(!input.hasSource ? ['fuente'] : []),
    ...(!input.hasCriterion ? ['criterio de aceptación'] : []),
  ];
  return missing.length
    ? `Borrador incompleto: falta ${missing.join(' y ')}`
    : 'Campos registrados · no implica aprobación';
}

const priorityLabels: Record<RequirementPriorityCategory, string> = {
  must: 'Must · imprescindible para la entrega',
  should: 'Should · importante, con alternativa temporal',
  could: 'Could · aporta valor si hay capacidad',
  wont: "Won't · no en esta entrega",
};

export function priorityLabel(priority?: { category: RequirementPriorityCategory; rationale: string }): string {
  return priority ? priorityLabels[priority.category] : 'Sin priorizar';
}

const reviewLabels: Record<CriterionReviewState, string> = {
  not_requested: 'Sin revisión solicitada',
  pending: 'Pendiente de revisión',
  reviewed: 'Criterio revisado explícitamente',
};

export function reviewStateLabel(state: CriterionReviewState): string {
  return reviewLabels[state];
}

export function questionAnchorId(id: string): string {
  return `export-question-${id}`;
}
