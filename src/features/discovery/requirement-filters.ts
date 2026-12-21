import { matchesProjectName } from './project-search.ts';
import type { CriterionReviewState, RequirementKind, RequirementPriorityCategory } from './web.ts';

export type RequirementStatusFilter = 'all' | 'incomplete' | 'complete' | 'pending_review';
export type RequirementPriorityFilter = 'all' | 'none' | 'prioritized' | RequirementPriorityCategory | (string & {});
export type RequirementKindFilter = 'all' | RequirementKind;

export interface RequirementFilterCriteria {
  readonly status: RequirementStatusFilter;
  readonly priority: RequirementPriorityFilter;
  readonly kind: RequirementKindFilter;
  readonly lifecycle?: string;
  readonly objectiveId?: string;
  readonly query?: string;
}

export interface FilterableRequirement {
  readonly id?: number;
  readonly codeNumber?: number;
  readonly statement?: string;
  readonly kind: string;
  readonly sourceId: string | null;
  readonly acceptanceCriterion: string | null;
  readonly criterionReviewState: string;
  readonly priority: string | null;
  readonly priorityData?: { readonly value: string } | null;
  readonly lifecycleState?: string;
  readonly objectiveId?: string | null;
  /** Missing fields per the project's methodology; falls back to source + criterion. */
  readonly missingCount?: number;
  /** Priority value under the project's current method (null = unprioritized). */
  readonly currentPriorityValue?: string | null;
}

export function matchesRequirementFilters(
  requirement: FilterableRequirement,
  filters: RequirementFilterCriteria,
): boolean {
  const isIncomplete = requirement.missingCount !== undefined
    ? requirement.missingCount > 0
    : !requirement.sourceId || !requirement.acceptanceCriterion;
  const reviewState = requirement.criterionReviewState as CriterionReviewState;
  const effectivePriority = requirement.currentPriorityValue !== undefined
    ? requirement.currentPriorityValue
    : requirement.priorityData?.value ?? requirement.priority;

  if (filters.status === 'incomplete' && !isIncomplete) return false;
  if (filters.status === 'complete' && isIncomplete) return false;
  if (filters.status === 'pending_review' && reviewState !== 'pending') return false;

  if (filters.priority === 'none' && effectivePriority !== null) return false;
  if (filters.priority === 'prioritized' && effectivePriority === null) return false;
  if (
    filters.priority !== 'all' &&
    filters.priority !== 'none' &&
    filters.priority !== 'prioritized' &&
    effectivePriority !== filters.priority
  ) {
    return false;
  }

  if (filters.kind !== 'all' && (requirement.kind || 'functional') !== filters.kind) {
    return false;
  }

  if (filters.lifecycle && filters.lifecycle !== 'all' && (requirement.lifecycleState || 'draft') !== filters.lifecycle) {
    return false;
  }

  if (filters.objectiveId && filters.objectiveId !== 'all') {
    if (filters.objectiveId === 'none' && requirement.objectiveId) return false;
    if (filters.objectiveId !== 'none' && requirement.objectiveId !== filters.objectiveId) return false;
  }

  if (filters.query?.trim()) {
    const num = requirement.codeNumber ?? requirement.id;
    const reqCode = num !== undefined ? `REQ-${String(num).padStart(3, '0')}` : '';
    const haystack = `${reqCode} ${requirement.statement ?? ''} ${requirement.acceptanceCriterion ?? ''}`;
    if (!matchesProjectName(haystack, filters.query)) return false;
  }

  return true;
}

export interface MoscowBalance {
  readonly must: number;
  readonly should: number;
  readonly could: number;
  readonly wont: number;
  readonly unprioritized: number;
  readonly prioritizedTotal: number;
  readonly mustPercent: number;
  readonly exceedsSixtyPercent: boolean;
}

export function analyzeMoscowBalance(
  requirements: readonly { readonly priority: string | null }[],
): MoscowBalance {
  let must = 0;
  let should = 0;
  let could = 0;
  let wont = 0;
  let unprioritized = 0;

  for (const req of requirements) {
    if (req.priority === 'must') must += 1;
    else if (req.priority === 'should') should += 1;
    else if (req.priority === 'could') could += 1;
    else if (req.priority === 'wont') wont += 1;
    else unprioritized += 1;
  }

  const prioritizedTotal = must + should + could + wont;
  const mustPercent = prioritizedTotal > 0 ? Math.round((must / prioritizedTotal) * 100) : 0;

  return {
    must,
    should,
    could,
    wont,
    unprioritized,
    prioritizedTotal,
    mustPercent,
    exceedsSixtyPercent: prioritizedTotal >= 2 && mustPercent > 60,
  };
}
