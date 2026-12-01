import assert from 'node:assert/strict';
import test from 'node:test';
import {
  displayRequirementId,
  priorityLabel,
  requirementCompletenessLabel,
  reviewStateLabel,
} from './export.ts';

test('assigns stable REQ identifiers to saved requirements', () => {
  assert.equal(displayRequirementId(1), 'REQ-001');
  assert.equal(displayRequirementId(1042), 'REQ-1042');
});

test('keeps incomplete drafts distinct from complete fields that are not approval', () => {
  assert.equal(requirementCompletenessLabel({ hasSource: false, hasCriterion: false }), 'Borrador incompleto: falta fuente y criterio de aceptación');
  assert.equal(requirementCompletenessLabel({ hasSource: true, hasCriterion: false }), 'Borrador incompleto: falta criterio de aceptación');
  assert.equal(requirementCompletenessLabel({ hasSource: true, hasCriterion: true }), 'Campos registrados · no implica aprobación');
});

test('labels priority as undecided unless the saved category and rationale exist', () => {
  assert.equal(priorityLabel(undefined), 'Sin priorizar');
  assert.equal(priorityLabel({ category: 'must', rationale: 'Necesario para el primer uso.' }), 'Must · imprescindible para la entrega');
  assert.equal(priorityLabel({ category: 'wont', rationale: 'Se deja fuera.' }), "Won't · no en esta entrega");
});

test('preserves the separate criterion review states', () => {
  assert.equal(reviewStateLabel('not_requested'), 'Sin revisión solicitada');
  assert.equal(reviewStateLabel('pending'), 'Pendiente de revisión');
  assert.equal(reviewStateLabel('reviewed'), 'Criterio revisado explícitamente');
});
