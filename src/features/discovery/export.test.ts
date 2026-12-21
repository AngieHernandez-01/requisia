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

test('CSV export neutralizes spreadsheet formula injection', () => {
  const base = { id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', name: 'P', problem: null, affectedPeople: [], sources: [], questions: [] };
  const csv = buildTraceabilityCsv({
    ...base,
    requirements: [{ id: 1, statement: '=HYPERLINK("http://evil.test","x")', kind: 'functional', sourceId: null, sourceTitle: null, sourceUrl: null, acceptanceCriterion: '+1+1', criterionReviewState: 'reviewed', criterionReviewRevision: 1, priority: null, priorityRationale: null, questionLinks: [] }],
  } as unknown as Parameters<typeof buildTraceabilityCsv>[0]);
  assert.match(csv, /"'=HYPERLINK\(""http:\/\/evil\.test"",""x""\)"/);
  assert.match(csv, /'\+1\+1/);
  assert.doesNotMatch(csv, /(^|,)[=+@]/m);
});

test('exports requirement measurements, checklists, custom tables, and attachments in Markdown', () => {
  const md = buildMarkdownReport({
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    name: 'Remodelación de estudio',
    problem: 'Adecuar espacio físico.',
    affectedPeople: ['Arquitecto'],
    sources: [],
    questions: [],
    requirements: [
      {
        id: 1,
        codeNumber: 1,
        statement: 'El muro principal debe respetar las medidas estructurales.',
        kind: 'functional',
        sourceId: null,
        sourceTitle: null,
        sourceUrl: null,
        acceptanceCriterion: 'Validado con plano aprobado.',
        criterionReviewState: 'not_requested',
        criterionReviewRevision: 0,
        priority: 'must',
        priorityRationale: 'Seguridad estructural.',
        measurements: [{ label: 'Altura libre', value: '2.60', unit: 'm' }],
        checklist: [
          { id: 'c1', text: 'Verificar plano eléctrico', checked: true },
          { id: 'c2', text: 'Confirmar carga máxima', checked: false },
        ],
        customTables: [
          {
            id: 't1',
            title: 'Acabados',
            columns: ['Ambiente', 'Material'],
            rows: [['Estudio', 'Porcelanato mate']],
          },
        ],
        questionLinks: [],
      },
    ],
    attachments: [
      {
        id: 'att-1',
        requirementId: 1,
        title: 'Plano planta baja',
        fileName: 'planta-baja.png',
        mimeType: 'image/png',
        sizeBytes: 12000,
      },
      {
        id: 'att-2',
        requirementId: null,
        title: 'Presupuesto general',
        fileName: 'presupuesto.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 24000,
      },
    ],
  });

  assert.match(md, /\| Altura libre \| 2\.60 \| m \|/);
  assert.match(md, /- \[x\] Verificar plano eléctrico/);
  assert.match(md, /- \[ \] Confirmar carga máxima/);
  assert.match(md, /#### Acabados/);
  assert.match(md, /\| Estudio \| Porcelanato mate \|/);
  assert.match(md, /\*\*Plano planta baja\*\* \(`planta-baja\.png`\)/);
  assert.match(md, /## Anexo de planos y archivos adjuntos/);
  assert.match(md, /\*\*Presupuesto general\*\* \(`presupuesto\.pdf`\)/);
});

test('exports governance modules (objectives, risks, stakeholders, versions, signoffs, dependencies) in Markdown', () => {
  const md = buildMarkdownReport({
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    name: 'Sistema clínico',
    problem: 'Trazabilidad.',
    affectedPeople: ['Médicos'],
    sources: [],
    questions: [],
    governance: {
      generalObjective: 'Garantizar trazabilidad total.',
      objectives: [{ id: 'o1', code: 'OBJ-1', title: 'Reducir errores en 90%' }],
      inScope: ['Toma de muestras'],
      outOfScope: ['Facturación'],
      risks: [{ id: 'r1', title: 'Falla de red', probability: 'high', impact: 'high', mitigation: 'Modo offline', owner: 'TI' }],
      stakeholders: [{ id: 's1', name: 'Dirección', role: 'Sponsor', decisionLevel: 'approver' }],
      versions: [{ id: 'v1', version: 'v1.0', date: '2026-12-16', author: 'Angie', summary: 'Entrega inicial', status: 'approved' }],
      signoffs: [{ id: 'sg1', name: 'Comité', role: 'Aprobador', status: 'approved', date: '2026-12-16' }],
    },
    requirements: [
      {
        id: 1,
        codeNumber: 1,
        statement: 'Registrar código de barras.',
        kind: 'functional',
        sourceId: null,
        sourceTitle: null,
        sourceUrl: null,
        acceptanceCriterion: null,
        criterionReviewState: 'not_requested',
        criterionReviewRevision: 0,
        priority: null,
        priorityRationale: null,
        lifecycleState: 'approved',
        objectiveId: 'o1',
        dependencies: [{ targetRequirementId: 2, relation: 'depends_on' }],
        questionLinks: [],
      },
      {
        id: 2,
        codeNumber: 2,
        statement: 'Autenticar personal.',
        kind: 'functional',
        sourceId: null,
        sourceTitle: null,
        sourceUrl: null,
        acceptanceCriterion: null,
        criterionReviewState: 'not_requested',
        criterionReviewRevision: 0,
        priority: null,
        priorityRationale: null,
        questionLinks: [],
      },
    ],
  });

  assert.match(md, /### Objetivo general/);
  assert.match(md, /\*\*OBJ-1:\*\* Reducir errores en 90%/);
  assert.match(md, /## Matriz de Stakeholders/);
  assert.match(md, /## Matriz de Riesgos/);
  assert.match(md, /\| \*\*Falla de red\*\* \| Alta \| Alta \| Crítico \| Modo offline \| TI \|/);
  assert.match(md, /## Control de Versiones/);
  assert.match(md, /## Aprobación y Firmas/);
  assert.match(md, /\*\*Ciclo de vida:\*\* Aprobado/);
  assert.match(md, /\*\*Dependencias \/ Conflictos:\*\* Depende de REQ-002/);
});

test('exports omit priority columns and lines when the project uses no prioritization', () => {
  const report = {
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', name: 'Libre', problem: null, affectedPeople: [], sources: [], questions: [],
    prioritizationMethod: 'none',
    requirements: [{ id: 1, statement: 'Registrar reservas.', kind: 'functional', sourceId: null, sourceTitle: null, sourceUrl: null, acceptanceCriterion: null, criterionReviewState: 'not_requested', criterionReviewRevision: 0, priority: 'wont', priorityRationale: 'Vieja', questionLinks: [] }],
  } as unknown as Parameters<typeof buildTraceabilityCsv>[0];
  const csv = buildTraceabilityCsv(report);
  assert.doesNotMatch(csv, /Prioridad|Justificación/);
  const md = buildMarkdownReport(report, 'none');
  assert.doesNotMatch(md, /Prioridad|Won't|Fuera de alcance/);
  assert.match(md, /Documento libre/);
});
