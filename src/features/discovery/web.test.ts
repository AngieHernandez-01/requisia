import assert from 'node:assert/strict';
import test from 'node:test';
import { attachmentIdFromRoute, projectIdFromRoute, parseProjectGlossaryInput, parseProjectGovernanceInput, parseProjectInput, parseProjectContextUpdateInput, parseProjectNoteInput, parseProjectSourceInput, parseProjectTemplateUpdateInput, parseQuestionInput, parseRequirementBlocksInput, parseRequirementGovernanceInput, parseRequirementInput, parseRequirementPriorityInput, parseRequirementQuestionLinksInput, parseCriterionReviewInput, transitionCriterionReview, requirementIdFromRoute, parseQuestionResolutionInput } from './web.ts';

test('validates and normalizes a nonblank question resolution answer', () => {
  assert.deepEqual(parseQuestionResolutionInput({ answer: '  Confirmado con el equipo.  ' }), { answer: 'Confirmado con el equipo.' });
  for (const value of [null, [], {}, { answer: '  ' }, { answer: 42 }, { answer: 'x'.repeat(5001) }]) {
    assert.throws(() => parseQuestionResolutionInput(value), /respuesta/i);
  }
});

test('accepts a UUID route ID and rejects absent or malformed IDs', () => {
  const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  assert.equal(projectIdFromRoute(id), id);
  assert.throws(() => projectIdFromRoute(undefined), /ID de proyecto no válido/i);
  assert.throws(() => projectIdFromRoute('not-a-uuid'), /ID de proyecto no válido/i);
});

test('validates optional incomplete project context without inventing values', () => {
  assert.deepEqual(parseProjectInput({ name: '  Research  ', problem: '', affectedPeople: [] }), {
    name: 'Research',
  });
  assert.throws(() => parseProjectInput({ name: ' ', problem: '', affectedPeople: [] }), /El nombre del proyecto debe tener entre 1 y 120 caracteres/);
  assert.throws(() => parseProjectInput({ name: 'Valid', problem: '', affectedPeople: [''] }), /personas afectadas/i);
});

test('validates partial project context updates and preserves explicit clearing', () => {
  assert.deepEqual(parseProjectContextUpdateInput({ problem: '  Improve access  ' }), { problem: 'Improve access' });
  assert.deepEqual(parseProjectContextUpdateInput({ affectedPeople: [' Families ', 'Teachers'] }), { affectedPeople: ['Families', 'Teachers'] });
  assert.deepEqual(parseProjectContextUpdateInput({ problem: null, affectedPeople: null }), { problem: null, affectedPeople: null });
  assert.deepEqual(parseProjectContextUpdateInput({ problem: '  ', affectedPeople: [] }), { problem: null, affectedPeople: null });
  assert.throws(() => parseProjectContextUpdateInput({}), /contexto/i);
  assert.throws(() => parseProjectContextUpdateInput({ name: 'No editable context field' }), /contexto/i);
  assert.throws(() => parseProjectContextUpdateInput({ problem: 42 }), /problema/i);
  assert.throws(() => parseProjectContextUpdateInput({ affectedPeople: [''] }), /personas afectadas/i);
  assert.throws(() => parseProjectContextUpdateInput({ problem: 'x'.repeat(2001) }), /problema/i);
  assert.throws(() => parseProjectContextUpdateInput({ affectedPeople: Array.from({ length: 21 }, () => 'Grupo') }), /personas afectadas/i);
});

test('validates and normalizes a question prompt', () => {
  assert.deepEqual(parseQuestionInput({ prompt: ' Which source? ' }), { prompt: 'Which source?' });
  assert.throws(() => parseQuestionInput({ prompt: ' ' }), /pregunta/i);
});

test('validates project source title and normalizes safe HTTP(S) URLs', () => {
  assert.deepEqual(parseProjectSourceInput({ title: '  Guía de campo  ', url: ' https://example.test/guia ' }), {
    title: 'Guía de campo',
    url: 'https://example.test/guia',
  });
  assert.deepEqual(parseProjectSourceInput({ title: 'Portal', url: 'HTTP://Example.test:80/a' }), {
    title: 'Portal',
    url: 'http://example.test/a',
  });
  assert.throws(() => parseProjectSourceInput({ title: ' ', url: 'https://example.test' }), /título/i);
  assert.throws(() => parseProjectSourceInput({ title: 'Guía', url: 'not a url' }), /URL/i);
});

test('rejects unsafe or unsupported project source links', () => {
  for (const url of [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    'ftp://example.test/file',
    'https://user:password@example.test/guide',
    'https://@example.test/guide',
    '//example.test/guide',
  ]) {
    assert.throws(() => parseProjectSourceInput({ title: 'Guía', url }), /URL/i, url);
  }
});

test('validates requirement drafts and explicitly identifies missing source and criterion', () => {
  assert.deepEqual(parseRequirementInput({ statement: '  El sistema conserva los cambios.  ' }), {
    statement: 'El sistema conserva los cambios.', kind: 'functional', meaningChanged: false,
  });
  assert.deepEqual(parseRequirementInput({
    statement: ' Mostrar evidencia ',
    kind: 'non_functional',
    sourceId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    acceptanceCriterion: ' Dado un cambio, cuando se guarda, entonces persiste. ',
  }), {
    statement: 'Mostrar evidencia',
    kind: 'non_functional',
    sourceId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    acceptanceCriterion: 'Dado un cambio, cuando se guarda, entonces persiste.',
    meaningChanged: false,
  });
  assert.deepEqual(parseRequirementInput({ statement: 'Requirement', acceptanceCriterion: 'Criterion' }), {
    statement: 'Requirement', kind: 'functional', acceptanceCriterion: 'Criterion', meaningChanged: false,
  });
  assert.deepEqual(parseRequirementInput({ statement: 'Requirement', sourceId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479' }), {
    statement: 'Requirement', kind: 'functional', sourceId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', meaningChanged: false,
  });
  assert.throws(() => parseRequirementInput({ statement: ' ' }), /requisito/i);
  assert.throws(() => parseRequirementInput({ statement: 'x'.repeat(5001) }), /requisito/i);
  assert.throws(() => parseRequirementInput({ statement: 'Valid', kind: 'invalid' }), /tipo de requisito/i);
  assert.throws(() => parseRequirementInput({ statement: 'Valid', sourceId: 'not-a-uuid' }), /fuente/i);
  assert.throws(() => parseRequirementInput({ statement: 'Valid', acceptanceCriterion: {} }), /criterio/i);
});

test('parses an optional meaning-change declaration without changing the default', () => {
  assert.equal(parseRequirementInput({ statement: 'Requirement' }).meaningChanged, false);
  assert.equal(parseRequirementInput({ statement: 'Requirement', meaningChanged: true }).meaningChanged, true);
  assert.throws(() => parseRequirementInput({ statement: 'Requirement', meaningChanged: 'yes' }), /significado/i);
});

test('advances criterion review only for declared meaning changes and exact pending revisions', () => {
  const clean = { state: 'not_requested' as const, revision: 0 };
  assert.deepEqual(transitionCriterionReview(clean, undefined, 'Criterion', false), clean);
  assert.deepEqual(transitionCriterionReview(clean, undefined, 'Criterion', true), { state: 'pending', revision: 1 });
  assert.deepEqual(transitionCriterionReview({ state: 'pending', revision: 1 }, 'Criterion', 'Revised criterion', false), { state: 'pending', revision: 2 });
  assert.deepEqual(transitionCriterionReview({ state: 'reviewed', revision: 1 }, 'Criterion', 'Changed criterion', false), { state: 'not_requested', revision: 2 });
  assert.deepEqual(transitionCriterionReview({ state: 'pending', revision: 2 }, 'Criterion', undefined, false), { state: 'not_requested', revision: 3 });
  assert.deepEqual(transitionCriterionReview({ state: 'not_requested', revision: 0 }, undefined, undefined, true), { state: 'not_requested', revision: 0 });
  assert.deepEqual(parseCriterionReviewInput({ revision: 3 }), { revision: 3 });
  for (const value of [null, {}, { revision: -1 }, { revision: 1.5 }, { revision: '3' }]) {
    assert.throws(() => parseCriterionReviewInput(value), /revisión/i);
  }
});

test('parses only positive 32-bit numeric requirement route IDs', () => {
  assert.equal(requirementIdFromRoute('12'), 12);
  for (const value of [undefined, '0', '-1', '1.5', '1x', '2147483648']) {
    assert.throws(() => requirementIdFromRoute(value), /ID de requisito/i);
  }
});

test('validates an explicit bounded unique selection of project question links', () => {
  const first = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const second = '123e4567-e89b-42d3-a456-426614174000';
  assert.deepEqual(parseRequirementQuestionLinksInput({ questionIds: [first.toUpperCase(), second] }), {
    questionIds: [first, second],
  });
  assert.deepEqual(parseRequirementQuestionLinksInput({ questionIds: [] }), { questionIds: [] });
  for (const value of [null, [], {}, { questionIds: 'not-an-array' }, { questionIds: [first, first] }, { questionIds: ['not-a-uuid'] }]) {
    assert.throws(() => parseRequirementQuestionLinksInput(value), /preguntas/i);
  }
  assert.throws(() => parseRequirementQuestionLinksInput({ questionIds: Array.from({ length: 51 }, (_, index) =>
    `${String(index + 1).padStart(8, '0')}-ac10-4372-a567-0e02b3c4d479`) }), /preguntas/i);
});

test('validates an explicit MoSCoW category and nonblank rationale', () => {
  assert.deepEqual(parseRequirementPriorityInput({ category: 'must', rationale: '  Necesario para el primer uso.  ' }), {
    category: 'must',
    rationale: 'Necesario para el primer uso.',
    priorityData: { method: 'moscow', value: 'must', rationale: 'Necesario para el primer uso.' },
  });
  for (const category of ['should', 'could', 'wont']) {
    assert.deepEqual(parseRequirementPriorityInput({ category, rationale: 'Reason' }), {
      category,
      rationale: 'Reason',
      priorityData: { method: 'moscow', value: category, rationale: 'Reason' },
    });
  }
  for (const category of ['', 'Must', 'later', null]) {
    assert.throws(() => parseRequirementPriorityInput({ category, rationale: 'Reason' }), /prioridad/i);
  }
  for (const rationale of ['', '   ', null, { text: 'Reason' }]) {
    assert.throws(() => parseRequirementPriorityInput({ category: 'could', rationale }), /justificación/i);
  }
});

test('validates multidisciplinary prioritization methods (RAG, RICE, Expert Judgment, Custom) and ISO 25010:2023 NFRs', () => {
  const rag = parseRequirementPriorityInput({ method: 'rag', value: 'red', rationale: 'Riesgo estructural crítico' });
  assert.equal(rag.category, null);
  assert.equal(rag.priorityData.method, 'rag');
  assert.equal(rag.priorityData.value, 'red');

  const rice = parseRequirementPriorityInput({
    method: 'rice',
    value: '48',
    score: 48,
    metrics: { reach: 400, impact: 3, confidence: 80, effort: 20 },
    rationale: 'Alto impacto medido en pilotos',
  });
  assert.equal(rice.priorityData.score, 48);

  const custom = parseRequirementPriorityInput({
    method: 'custom',
    value: 'Nivel A+',
    label: 'Nivel A+ (Comité clínico)',
    rationale: 'Validado por comité',
  });
  assert.equal(custom.priorityData.label, 'Nivel A+ (Comité clínico)');

  const safetyReq = parseRequirementInput({
    statement: 'El equipo debe detenerse automáticamente si supera 60 °C.',
    kind: 'non_functional',
    nfrCategory: 'safety',
    verificationMethod: 'test',
  });
  assert.equal(safetyReq.nfrCategory, 'safety');
});

test('validates project templates, custom prioritization explanation, and IREB glossary', () => {
  const proj = parseProjectInput({
    name: 'Clínica Norte',
    domain: 'health',
    methodology: 'predictive',
    exportStandard: 'technical_sheet',
    prioritizationMethod: 'custom',
    customPrioritization: { name: 'Triaje institucional', description: 'Nivel 1 a 3 según riesgo clínico.' },
    writingSyntax: 'ears',
    includeStarterQuestions: true,
  });
  assert.equal(proj.domain, 'health');
  assert.equal(proj.includeStarterQuestions, true);
  assert.equal(proj.customPrioritization?.name, 'Triaje institucional');

  assert.throws(
    () => parseProjectInput({ name: 'Sin explicación', prioritizationMethod: 'custom' }),
    /personalizado/i,
  );

  assert.deepEqual(
    parseProjectTemplateUpdateInput({ prioritizationMethod: 'eisenhower', exportStandard: 'volere' }),
    { prioritizationMethod: 'eisenhower', exportStandard: 'volere' },
  );
  assert.throws(() => parseProjectTemplateUpdateInput({}), /al menos una opción/i);

  const glossary = parseProjectGlossaryInput({
    terms: [{ id: 'g1', term: '  RTM  ', definition: '  Matriz de trazabilidad de requisitos.  ' }],
  });
  assert.deepEqual(glossary, [{ id: 'g1', term: 'RTM', definition: 'Matriz de trazabilidad de requisitos.' }]);
  assert.equal(parseProjectGlossaryInput({ terms: [] }), null);
  assert.throws(() => parseProjectGlossaryInput({ terms: [{ term: '', definition: 'x' }] }), /término/i);
});

test('validates plain-text project notes with optional source and open-question references', () => {
  assert.deepEqual(parseProjectNoteInput({ body: '  Confirmar el dato con el equipo.  ', sourceId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', questionId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479' }), {
    body: 'Confirmar el dato con el equipo.',
    sourceId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    questionId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  });
  assert.deepEqual(parseProjectNoteInput({ body: '  Nota independiente  ' }), { body: 'Nota independiente' });
  assert.throws(() => parseProjectNoteInput({ body: ' ' }), /nota/i);
  assert.throws(() => parseProjectNoteInput({ body: { text: 'no es texto plano' } }), /nota/i);
  assert.throws(() => parseProjectNoteInput({ body: 'x'.repeat(5001) }), /nota/i);
  assert.throws(() => parseProjectNoteInput({ body: 'Texto', sourceId: 'not-a-uuid' }), /fuente/i);
  assert.throws(() => parseProjectNoteInput({ body: 'Texto', questionId: 'not-a-uuid' }), /pregunta/i);
});

test('validates optional project assumptions and constraints in context updates', () => {
  assert.deepEqual(
    parseProjectContextUpdateInput({
      assumptions: [' Cuenta institucional activa '],
      constraints: [' Horario 08:00 a 18:00 '],
    }),
    {
      assumptions: ['Cuenta institucional activa'],
      constraints: ['Horario 08:00 a 18:00'],
    },
  );
  assert.deepEqual(parseProjectContextUpdateInput({ assumptions: [] }), { assumptions: null });
  assert.throws(() => parseProjectContextUpdateInput({ constraints: ['   '] }), /restricciones/i);
});

test('validates requirement rich blocks (measurements, checklist, customTables) and attachment IDs', () => {
  assert.equal(attachmentIdFromRoute('f47ac10b-58cc-4372-a567-0e02b2c3d479'), 'f47ac10b-58cc-4372-a567-0e02b2c3d479');
  assert.throws(() => attachmentIdFromRoute('bad-id'), /archivo adjunto/i);

  const parsed = parseRequirementBlocksInput({
    measurements: [{ label: ' Altura libre ', value: ' 2.60 ', unit: ' m ' }],
    checklist: [{ id: 'c1', text: ' Verificar plano eléctrico ', checked: true }],
    customTables: [
      {
        id: 't1',
        title: ' Acabados ',
        columns: [' Ambiente ', ' Material '],
        rows: [[' Cocina ', ' Porcelanato ']],
      },
    ],
  });
  assert.deepEqual(parsed, {
    measurements: [{ label: 'Altura libre', value: '2.60', unit: 'm' }],
    checklist: [{ id: 'c1', text: 'Verificar plano eléctrico', checked: true }],
    customTables: [
      {
        id: 't1',
        title: 'Acabados',
        columns: ['Ambiente', 'Material'],
        rows: [['Cocina', 'Porcelanato']],
      },
    ],
  });

  assert.deepEqual(parseRequirementBlocksInput({ measurements: [], checklist: [] }), {
    measurements: null,
    checklist: null,
  });

  assert.throws(() => parseRequirementBlocksInput({}), /al menos un bloque/i);
  assert.throws(() => parseRequirementBlocksInput({ measurements: [{ label: '', value: '1', unit: 'm' }] }), /parámetro/i);
  assert.throws(() => parseRequirementBlocksInput({ checklist: [{ id: '1', text: '  ', checked: false }] }), /ítem del checklist/i);
  assert.throws(
    () =>
      parseRequirementBlocksInput({
        customTables: [{ id: 't1', title: 'T', columns: ['A', 'B'], rows: [['solo 1']] }],
      }),
    /número de columnas/i,
  );
});

test('validates project governance (objectives, risks, stakeholders, versions, signoffs) and requirement dependencies', () => {
  const gov = parseProjectGovernanceInput({
    generalObjective: '  Estandarizar reservas del laboratorio.  ',
    objectives: [{ id: 'o1', code: 'OBJ-1', title: 'Reducir choques de horario' }],
    inScope: ['Reserva de cámaras'],
    outOfScope: ['Facturación externa'],
    risks: [{ id: 'r1', title: 'Falta de inventario actualizado', probability: 'high', impact: 'high', mitigation: 'Sincronización diaria' }],
    stakeholders: [{ id: 's1', name: 'Coordinación', role: 'Sponsor', decisionLevel: 'approver' }],
    versions: [{ id: 'v1', version: 'v1.0', date: '2026-12-16', author: 'Angie', summary: 'Versión inicial', status: 'approved' }],
    signoffs: [{ id: 'sg1', name: 'Dirección', role: 'Aprobador', status: 'approved', date: '2026-12-16' }],
  });
  assert.equal(gov.generalObjective, 'Estandarizar reservas del laboratorio.');
  assert.equal(gov.risks?.[0]?.probability, 'high');
  assert.equal(gov.stakeholders?.[0]?.decisionLevel, 'approver');
  assert.throws(() => parseProjectGovernanceInput({}), /al menos una sección/i);

  const reqGov = parseRequirementGovernanceInput({
    lifecycleState: 'approved',
    objectiveId: 'o1',
    dependencies: [{ targetRequirementId: 2, relation: 'depends_on', note: 'Requiere autenticación previa' }],
  });
  assert.equal(reqGov.lifecycleState, 'approved');
  assert.equal(reqGov.dependencies?.[0]?.targetRequirementId, 2);
  assert.throws(() => parseRequirementGovernanceInput({ lifecycleState: 'invalid' }), /ciclo de vida/i);
});

test('projects can opt out of methodology, standard and prioritization, but requirements cannot be prioritized with "none"', () => {
  const parsed = parseProjectTemplateUpdateInput({ methodology: 'none', exportStandard: 'none', prioritizationMethod: 'none' });
  assert.equal(parsed.methodology, 'none');
  assert.equal(parsed.exportStandard, 'none');
  assert.equal(parsed.prioritizationMethod, 'none');
  assert.throws(() => parseRequirementPriorityInput({ method: 'none', value: 'x', rationale: 'Motivo' }), /método de priorización/i);
});

test('validates project tags and archive state in context updates', () => {
  assert.deepEqual(
    parseProjectContextUpdateInput({ tags: [' Blender ', 'blender', 'Cliente', '  '], archived: true }),
    { tags: ['Blender', 'Cliente'], archived: true },
  );
  assert.deepEqual(parseProjectContextUpdateInput({ tags: [] }), { tags: null });
  assert.deepEqual(parseProjectContextUpdateInput({ archived: false }), { archived: false });
  assert.throws(() => parseProjectContextUpdateInput({ archived: 'yes' }), /archivo/i);
  assert.throws(() => parseProjectContextUpdateInput({ tags: ['a'.repeat(41)] }), /40 caracteres/i);
});
