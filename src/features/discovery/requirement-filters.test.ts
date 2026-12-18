import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeMoscowBalance, matchesRequirementFilters, type FilterableRequirement } from './requirement-filters.ts';

const completeMustFr: FilterableRequirement = {
  id: 1,
  statement: 'Reservar cámara del laboratorio.',
  kind: 'functional',
  sourceId: 'src-1',
  acceptanceCriterion: 'Dado X, cuando Y, entonces Z.',
  criterionReviewState: 'reviewed',
  priority: 'must',
};

const incompleteUnprioritizedFr: FilterableRequirement = {
  id: 2,
  statement: 'Reprogramar una reserva existente.',
  kind: 'functional',
  sourceId: null,
  acceptanceCriterion: null,
  criterionReviewState: 'not_requested',
  priority: null,
};

const pendingShouldNfr: FilterableRequirement = {
  id: 3,
  statement: 'Responder en menos de 2 segundos.',
  kind: 'non_functional',
  sourceId: 'src-1',
  acceptanceCriterion: 'Responde en menos de 2s.',
  criterionReviewState: 'pending',
  priority: 'should',
};

test('matchesRequirementFilters filters by status, MoSCoW priority, kind, and accent-insensitive query', () => {
  const all = [completeMustFr, incompleteUnprioritizedFr, pendingShouldNfr];

  assert.equal(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'all', kind: 'all' })).length, 3);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'incomplete', priority: 'all', kind: 'all' })), [incompleteUnprioritizedFr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'complete', priority: 'all', kind: 'all' })), [completeMustFr, pendingShouldNfr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'pending_review', priority: 'all', kind: 'all' })), [pendingShouldNfr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'none', kind: 'all' })), [incompleteUnprioritizedFr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'must', kind: 'all' })), [completeMustFr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'all', kind: 'non_functional' })), [pendingShouldNfr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'all', kind: 'all', query: 'CAMARA' })), [completeMustFr]);
  assert.deepEqual(all.filter((r) => matchesRequirementFilters(r, { status: 'all', priority: 'all', kind: 'all', query: 'REQ-003' })), [pendingShouldNfr]);
});

test('analyzeMoscowBalance computes distribution and flags when Must exceeds 60%', () => {
  const balanced = analyzeMoscowBalance([{ priority: 'must' }, { priority: 'should' }, { priority: 'could' }, { priority: null }]);
  assert.equal(balanced.prioritizedTotal, 3);
  assert.equal(balanced.mustPercent, 33);
  assert.equal(balanced.exceedsSixtyPercent, false);
  assert.equal(balanced.unprioritized, 1);

  const overloaded = analyzeMoscowBalance([{ priority: 'must' }, { priority: 'must' }, { priority: 'should' }]);
  assert.equal(overloaded.mustPercent, 67);
  assert.equal(overloaded.exceedsSixtyPercent, true);
});
