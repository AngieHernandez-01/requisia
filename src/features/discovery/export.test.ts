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

import { buildMarkdownReport, buildTraceabilityCsv, projectSlug, requirementKindLabel } from './export.ts';

test('exports project slug, Markdown report, and RFC 4180 CSV with UTF-8 BOM', () => {
  assert.equal(projectSlug('Préstamo de Cámaras — Lab 1!'), 'prestamo-de-camaras-lab-1');
  assert.equal(requirementKindLabel('functional'), 'Funcional (FR)');
  assert.equal(requirementKindLabel('non_functional'), 'No funcional (NFR)');

  const sample = {
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    name: 'Préstamo de equipos',
    problem: 'Evitar choques, "dobles reservas", y retrasos.',
    affectedPeople: ['Estudiantes', 'Técnicos'],
    sources: [{ id: 's1', title: 'Política', url: 'https://example.test/pol' }],
    questions: [
      { id: 'q1', prompt: '¿Se puede editar?', status: 'open', answer: null, resolvedAt: null },
      { id: 'q2', prompt: '¿Requiere aprobación?', status: 'resolved', answer: 'Sí, del técnico.', resolvedAt: new Date() },
    ],
    requirements: [{
      id: 1,
      statement: 'Reservar cámara, "sin conflictos".',
      kind: 'non_functional',
      sourceId: 's1',
      sourceTitle: 'Política',
      sourceUrl: 'https://example.test/pol',
      acceptanceCriterion: 'Responde en < 2s.',
      criterionReviewState: 'reviewed',
      criterionReviewRevision: 1,
      priority: 'must',
      priorityRationale: 'Flujo principal.',
      questionLinks: [{ id: 'q1', prompt: '¿Se puede editar?', status: 'open' }],
    }],
  };

  const md = buildMarkdownReport(sample);
  assert.match(md, /# Préstamo de equipos/);
  assert.match(md, /### REQ-001 · NFR/);
  assert.match(md, /- \[ \] ¿Se puede editar\?/);
  assert.match(md, /- \[x\] \*\*¿Requiere aprobación\?\*\* — Sí, del técnico\./);

  const csv = buildTraceabilityCsv(sample);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /REQ-001,No funcional \(NFR\),"Reservar cámara, ""sin conflictos""\."/);
});
