import type { CriterionReviewState, RequirementKind, RequirementPriorityCategory } from './web.ts';

export type RequirementStatusFilter = 'all' | 'incomplete' | 'complete' | 'pending_review';
export type RequirementPriorityFilter = 'all' | 'none' | RequirementPriorityCategory;
export type RequirementKindFilter = 'all' | RequirementKind;

export interface RequirementFilterCriteria {
  readonly status: RequirementStatusFilter;
  readonly priority: RequirementPriorityFilter;
  readonly kind: RequirementKindFilter;
}

export interface FilterableRequirement {
  readonly kind: string;
  readonly sourceId: string | null;
  readonly acceptanceCriterion: string | null;
  readonly criterionReviewState: string;
  readonly priority: string | null;
}

export function matchesRequirementFilters(
  requirement: FilterableRequirement,
  filters: RequirementFilterCriteria,
): boolean {
  const isIncomplete = !requirement.sourceId || !requirement.acceptanceCriterion;
  const reviewState = requirement.criterionReviewState as CriterionReviewState;

  if (filters.status === 'incomplete' && !isIncomplete) return false;
  if (filters.status === 'complete' && isIncomplete) return false;
  if (filters.status === 'pending_review' && reviewState !== 'pending') return false;

  if (filters.priority === 'none' && requirement.priority !== null) return false;
  if (filters.priority !== 'all' && filters.priority !== 'none' && requirement.priority !== filters.priority) {
    return false;
  }

  if (filters.kind !== 'all' && (requirement.kind || 'functional') !== filters.kind) {
    return false;
  }

  return true;
}
