import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesRequirementFilters, type FilterableRequirement } from './requirement-filters.ts';

const completeMustFr: FilterableRequirement = {
  kind: 'functional',
  sourceId: 'src-1',
  acceptanceCriterion: 'Dado X, cuando Y, entonces Z.',
  criterionReviewState: 'reviewed',
  priority: 'must',
};

const incompleteUnprioritizedFr: FilterableRequirement = {
  kind: 'functional',
  sourceId: null,
  acceptanceCriterion: null,
  criterionReviewState: 'not_requested',
  priority: null,
};

const pendingShouldNfr: FilterableRequirement = {
  kind: 'non_functional',
  sourceId: 'src-1',
  acceptanceCriterion: 'Responde en menos de 2s.',
  criterionReviewState: 'pending',
  priority: 'should',
};

test('matchesRequirementFilters filters by status, MoSCoW priority, and kind', () => {
  const all = [completeMustFr, incompleteUnprioritizedFr, pendingShouldNfr];

  assert.equal(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'all', kind: 'all' })).length, 3);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'incomplete', priority: 'all', kind: 'all' })), [incompleteUnprioritizedFr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'complete', priority: 'all', kind: 'all' })), [completeMustFr, pendingShouldNfr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'pending_review', priority: 'all', kind: 'all' })), [pendingShouldNfr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'none', kind: 'all' })), [incompleteUnprioritizedFr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'must', kind: 'all' })), [completeMustFr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'all', kind: 'non_functional' })), [pendingShouldNfr]);
});
