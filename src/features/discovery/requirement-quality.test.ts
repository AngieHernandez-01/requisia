import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeRequirementQuality } from './requirement-quality.ts';

test('analyzeRequirementQuality detects subjective ambiguous terms', () => {
  const hints = analyzeRequirementQuality('El sistema debe ser rápido, fácil e intuitivo.');
  assert.equal(hints.length, 1);
  assert.equal(hints[0]!.kind, 'ambiguity');
  assert.deepEqual(hints[0]!.matchedTerms, ['rápido/a', 'fácil', 'intuitivo/a']);
});

test('analyzeRequirementQuality returns no hints for clear verifiable requirements', () => {
  const hints = analyzeRequirementQuality(
    'Un estudiante puede solicitar el préstamo de una cámara para una fecha disponible.',
    'Dado un equipo disponible, cuando envía la solicitud, entonces el sistema responde en menos de 2 segundos.',
  );
  assert.deepEqual(hints, []);
});

test('analyzeRequirementQuality warns about compound requirements and implementation details', () => {
  const compound = analyzeRequirementQuality(
    'El sistema debe registrar al estudiante y validar su correo y asignar permisos y generar reportes y enviar notificaciones por correo.',
  );
  assert.ok(compound.some((hint) => hint.kind === 'compound'));

  const impl = analyzeRequirementQuality('La aplicación debe construirse con React y PostgreSQL.');
  assert.ok(impl.some((hint) => hint.kind === 'implementation'));
});

test('detects ambiguous words written with accents', () => {
  const hints = analyzeRequirementQuality('El tiempo de respuesta debe ser óptimo.');
  assert.ok(hints.some((hint) => hint.kind === 'ambiguity'), 'óptimo must be flagged like optimo');
  assert.equal(analyzeRequirementQuality('Optimización del flujo en 2 s.').length, 0, 'a longer word is not the ambiguous term');
});

test('quality hints have short labels for lists', async () => {
  const { qualityHintShortLabel } = await import('./requirement-quality.ts');
  const labels = analyzeRequirementQuality('Debe ser rápido y guardar en PostgreSQL.').map(qualityHintShortLabel);
  assert.deepEqual(labels, ['Ambiguo: rápido/a', 'Menciona tecnología']);
});

test('warns when the statement does not follow the project syntax or keeps template brackets', () => {
  const kinds = (text: string, syntax: 'free' | 'ears' | 'user_story') => analyzeRequirementQuality(text, '', syntax).map((h) => h.kind);
  assert.deepEqual(kinds('Cuando el docente confirma, el sistema debe enviar un correo.', 'ears'), []);
  assert.deepEqual(kinds('El sistema deberá registrar cada préstamo.', 'ears'), []);
  assert.deepEqual(kinds('Registrar cada préstamo.', 'ears'), ['syntax']);
  assert.deepEqual(kinds('Como docente, quiero reservar un equipo, para preparar mi clase.', 'user_story'), []);
  assert.deepEqual(kinds('Reservar un equipo.', 'user_story'), ['syntax']);
  assert.deepEqual(kinds('Reservar un equipo.', 'free'), []);
  assert.deepEqual(kinds('Como [rol de usuario], quiero reservar, para usarlo.', 'user_story'), ['placeholder']);
});
