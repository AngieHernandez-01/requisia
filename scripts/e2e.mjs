import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { randomUUID } from 'node:crypto';

const baseUrl = process.env.BASE_URL;
if (!baseUrl) throw new Error('BASE_URL must point to the running local web app');
// The suite exercises anonymous local use; with REQUIRE_AUTH=true every page redirects to /login.
const probe = await fetch(baseUrl, { redirect: 'manual' });
if (probe.status >= 300 && probe.status < 400 && (probe.headers.get('location') ?? '').includes('/login')) {
  throw new Error('The app requires sign-in. Start the server with REQUIRE_AUTH=false for the E2E suite (see README).');
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });

async function assertNoHorizontalOverflow(page, width, height = 844) {
  await page.setViewportSize({ width, height });
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert.ok(dimensions.content <= dimensions.viewport, `horizontal overflow at ${width}px: ${dimensions.content}px content in ${dimensions.viewport}px viewport`);
}

try {
  const creator = await browser.newContext({ viewport: { width: 320, height: 690 } });
  const page = await creator.newPage();
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.locator('html[lang=es]').waitFor();
  await assertNoHorizontalOverflow(page, 320, 690);
  await page.getByRole('heading', { name: 'Tus proyectos', level: 1 }).waitFor();
  const createLink = page.getByRole('link', { name: 'Nuevo proyecto', exact: true });
  const createLinkBounds = await createLink.boundingBox();
  assert.ok(createLinkBounds && createLinkBounds.y >= 0 && createLinkBounds.y + createLinkBounds.height <= 690, 'the create action must fit in the initial 320×690 viewport');
  assert.equal(await page.getByLabel('Nombre del proyecto').count(), 0, 'project creation fields must not appear on the project list');

  await createLink.click();
  await page.waitForURL(/\/projects\/new$/);
  await page.getByRole('heading', { name: 'Nuevo proyecto', level: 1 }).waitFor();
  const nextStepButton = page.getByRole('button', { name: 'Siguiente' });
  const nextBounds = await nextStepButton.boundingBox();
  assert.ok(nextBounds && nextBounds.y >= 0 && nextBounds.y + nextBounds.height <= 690, 'the wizard next button must fit in the initial 320×690 viewport');

  const name = `Prueba ${randomUUID()}`;
  await page.getByLabel('Nombre del proyecto').fill(name);
  await nextStepButton.click();
  await page.getByRole('heading', { name: '2. Plantilla y metodología', level: 2 }).waitFor();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('heading', { name: '3. Contexto inicial (opcional)', level: 2 }).waitFor();

  const problemField = page.getByLabel(/¿Qué problema quieres comprender\?/);
  const peopleField = page.getByLabel(/¿A quién afecta\?/);
  await problemField.fill('Contexto temporal de prueba');
  await peopleField.fill('Personas de prueba');
  await page.getByRole('button', { name: 'Atrás' }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  assert.equal(await page.getByLabel(/¿Qué problema quieres comprender\?/).inputValue(), 'Contexto temporal de prueba', 'navigating between wizard steps must retain problem input');
  assert.equal(await page.getByLabel(/¿A quién afecta\?/).inputValue(), 'Personas de prueba', 'navigating between wizard steps must retain people input');
  await page.getByLabel(/¿Qué problema quieres comprender\?/).fill('');
  await page.getByLabel(/¿A quién afecta\?/).fill('');
  await assertNoHorizontalOverflow(page, 390, 844);
  await assertNoHorizontalOverflow(page, 320, 690);

  await page.getByRole('button', { name: 'Crear proyecto' }).click();
  await page.waitForURL(/\/projects\/[0-9a-f-]+$/);
  const projectUrl = page.url();
  await assertNoHorizontalOverflow(page, 320, 690);
  await assertNoHorizontalOverflow(page, 390, 844);
  await page.goto(baseUrl, { waitUntil: 'networkidle' });

  const rowsBeforeSearchProject = await page.locator('.project-row').count();
  const searchTag = randomUUID().slice(0, 8);
  const searchProjectName = `Gestión Ágil ${searchTag}`;
  const searchProjectResponse = await page.request.post(`${baseUrl}/api/projects`, { data: { name: searchProjectName } });
  assert.equal(searchProjectResponse.status(), 201);
  await page.reload();
  const searchProjectRow = page.locator('.project-row').filter({ has: page.getByText(searchProjectName, { exact: true }) });
  assert.equal(await page.locator('.project-row').first().innerText().then((text) => text.includes(searchProjectName)), true, 'the most recently created project should appear first');
  assert.equal(await searchProjectRow.locator('.project-question-count').innerText(), '0 abiertas', 'the new project should retain its actual open-question count');
  assert.equal(await page.locator('.project-row').count(), rowsBeforeSearchProject + 1);

  const searchInput = page.getByRole('searchbox', { name: 'Buscar por nombre' });
  const clearSearch = page.getByRole('button', { name: 'Limpiar búsqueda' });
  assert.equal(await clearSearch.isVisible(), true, 'the search clear control should remain visible');
  // The tag keeps the search unique when earlier runs left projects in the same database.
  await searchInput.fill(`GESTION AGIL ${searchTag.toUpperCase()}`);
  await page.getByRole('status').filter({ hasText: '1 proyecto encontrado.' }).waitFor();
  assert.equal(await page.locator('.project-row').count(), 1, 'search should ignore case and accents while matching a substring');
  assert.equal(await page.locator('.project-row strong').innerText(), searchProjectName);
  await searchInput.fill('sin coincidencias');
  await page.getByRole('status').filter({ hasText: 'No hay proyectos que coincidan' }).waitFor();
  await page.getByRole('heading', { name: 'No hay resultados', level: 2 }).waitFor();
  await clearSearch.click();
  assert.equal(await searchInput.evaluate((input) => document.activeElement === input), true, 'clearing should restore focus to search');
  assert.equal(await page.locator('.project-row').count(), rowsBeforeSearchProject + 1, 'clearing should restore the full project list');

  const justCreated = page.locator('.project-row').filter({ has: page.getByText(name, { exact: true }) });
  assert.equal(await justCreated.locator('.project-question-count').innerText(), '0 abiertas', 'a project without questions must show an explicit zero count');
  assert.match(await justCreated.locator('.project-question-count').getAttribute('aria-label'), /^0 preguntas abiertas$/, 'the count must identify questions to assistive technology');
  const apiProjects = await (await page.request.get(`${baseUrl}/api/projects`)).json();
  const createdProjectId = projectUrl.match(/\/projects\/([^/]+)$/)?.[1];
  const apiProject = apiProjects.find((project) => project.id === createdProjectId);
  assert.deepEqual(Object.keys(apiProject).sort(), ['createdAt', 'id', 'name'], 'the public project API shape must remain unchanged');
  await page.goto(projectUrl, { waitUntil: 'networkidle' });

  const contextPanel = page.locator('#project-context');
  const contextEditor = contextPanel.locator('.context-edit-disclosure');
  await contextEditor.locator('summary').click();
  await contextEditor.getByLabel('¿Qué problema quieres comprender?').fill('Problema actualizado para el informe.');
  await contextEditor.getByRole('button', { name: 'Guardar contexto' }).click();
  await contextEditor.getByRole('status').filter({ hasText: 'Contexto guardado.' }).waitFor();
  await contextPanel.locator('.saved-context summary').click();
  await contextPanel.locator('.saved-context-content').getByText('Problema actualizado para el informe.', { exact: true }).waitFor();
  await page.reload();
  const reopenedContextEditor = page.locator('#project-context .context-edit-disclosure');
  await reopenedContextEditor.locator('summary').click();
  const reopenedProblem = reopenedContextEditor.getByLabel('¿Qué problema quieres comprender?');
  assert.equal(await reopenedProblem.inputValue(), 'Problema actualizado para el informe.');
  assert.equal(await reopenedContextEditor.getByLabel('¿A quién afecta?').count(), 0, 'people are edited once, as stakeholders');
  const legacyPeople = await page.request.patch(`${baseUrl}/api/projects/${createdProjectId}`, { data: { affectedPeople: ['Estudiantes', 'Docentes'] } });
  assert.equal(legacyPeople.status(), 204, 'the API still accepts affected groups');
  const partialContextUpdate = await page.request.patch(`${baseUrl}/api/projects/${createdProjectId}`, {
    data: { problem: 'Problema más reciente para el informe.' },
  });
  assert.equal(partialContextUpdate.status(), 204, 'a partial context update must succeed');
  let savedContext = await (await page.request.get(`${baseUrl}/api/projects/${createdProjectId}`)).json();
  assert.equal(savedContext.problem, 'Problema más reciente para el informe.');
  assert.deepEqual(savedContext.governance.stakeholders.map((person) => person.name), ['Estudiantes', 'Docentes'], 'affected groups must be preserved and read as stakeholders');
  const explicitPeopleClear = await page.request.patch(`${baseUrl}/api/projects/${createdProjectId}`, { data: { affectedPeople: [] } });
  assert.equal(explicitPeopleClear.status(), 204, 'an empty group list must explicitly clear affected groups');
  savedContext = await (await page.request.get(`${baseUrl}/api/projects/${createdProjectId}`)).json();
  assert.equal(savedContext.problem, 'Problema más reciente para el informe.', 'clearing groups must not change the problem');
  assert.equal(savedContext.affectedPeople, undefined, 'affected groups are no longer a separate field in the read shape');
  assert.deepEqual(savedContext.governance.stakeholders, [], 'clearing affected groups must leave no stakeholders behind');
  const invalidContextRequests = await Promise.all([
    page.request.patch(`${baseUrl}/api/projects/not-a-uuid`, { data: { problem: 'Invalid ID' } }),
    page.request.patch(`${baseUrl}/api/projects/${createdProjectId}`, { data: { name: 'Not a context field' } }),
    page.request.patch(`${baseUrl}/api/projects/f47ac10b-58cc-4372-a567-0e02b2c3d479`, { data: { problem: 'Missing project' } }),
  ]);
  assert.deepEqual(invalidContextRequests.map((response) => response.status()), [400, 400, 404]);
  const malformedContext = await page.request.patch(`${baseUrl}/api/projects/${createdProjectId}`, {
    data: '{broken json', headers: { 'content-type': 'application/json' },
  });
  assert.equal(malformedContext.status(), 400, 'malformed JSON must be rejected');

  await page.getByText('Aún no hay fuentes guardadas.').waitFor();
  await page.getByText('Añadir fuente', { exact: true }).click();
  await page.getByLabel('Título').fill('Guía de prueba');
  await page.getByLabel('URL HTTP o HTTPS').fill('https://example.test/guia');
  await page.getByRole('button', { name: 'Guardar fuente' }).click();
  const sourceLink = page.getByRole('link', { name: 'Guía de prueba', exact: true });
  await sourceLink.waitFor();
  assert.equal(await sourceLink.getAttribute('href'), 'https://example.test/guia');
  assert.equal(await sourceLink.getAttribute('target'), '_blank');
  assert.equal(await sourceLink.getAttribute('rel'), 'noopener noreferrer');
  assert.equal(await page.locator('.source-disclosure').evaluate((element) => element.open), false, 'source entry should stay collapsed unless the student opens it');
  const savedSources = await (await page.request.get(`${baseUrl}/api/projects/${createdProjectId}/sources`)).json();
  assert.match(savedSources[0].id, /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i, 'each source should receive a stable UUID');

  await page.getByRole('link', { name: 'Ver requisitos del proyecto' }).click();
  await page.waitForURL(`${projectUrl}/requirements`);
  await page.getByRole('heading', { name: 'Product Backlog', level: 1 }).waitFor(); // Software preset uses Scrum
  await page.getByLabel('Enunciado del requisito').fill('La aplicación conserva un borrador.');
  await page.getByRole('button', { name: 'Guardar borrador' }).click();
  const createdRequirement = page.locator('.requirement-item').filter({ hasText: 'La aplicación conserva un borrador.' });
  await createdRequirement.waitFor();
  await createdRequirement.getByText('Falta criterio y prioridad', { exact: true }).waitFor();
  await createdRequirement.getByText('Sin fuente (opcional)').waitFor();
  await createdRequirement.getByText('Falta definir el criterio').waitFor();
  const requirementIdLabel = await createdRequirement.locator('.requirement-heading strong').innerText();
  assert.match(requirementIdLabel, /^REQ-\d{3,}$/);
  // The REQ code restarts per project; the DOM id carries the database id.
  const requirementNumericId = Number((await createdRequirement.getAttribute('id')).slice('requirement-'.length));
  const requirementCard = page.locator(`#requirement-${requirementNumericId}`);
  assert.equal(await requirementCard.locator('.requirement-priority span').innerText(), 'Sin priorizar', 'a new requirement must not receive a default priority');
  const invalidPriorityCategory = await page.request.put(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}/priority`, { data: { category: 'later', rationale: 'Reason' } });
  assert.equal(invalidPriorityCategory.status(), 400, 'unknown priority categories must be rejected');
  const blankPriorityRationale = await page.request.put(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}/priority`, { data: { category: 'must', rationale: '   ' } });
  assert.equal(blankPriorityRationale.status(), 400, 'blank priority rationales must be rejected');
  const priorityDetails = requirementCard.locator('.priority-disclosure');
  await priorityDetails.locator('summary').click();
  const priorityCategory = requirementCard.getByLabel('Categoría de prioridad');
  assert.equal(await priorityCategory.inputValue(), '', 'an unprioritized draft must have no selected category');
  await priorityCategory.selectOption('must');
  await requirementCard.getByLabel('Justificación de esta prioridad').fill('Es imprescindible para comprobar el recorrido principal.');
  await requirementCard.getByRole('button', { name: 'Guardar prioridad' }).click();
  await requirementCard.locator('.requirement-priority span').filter({ hasText: 'Must · imprescindible para la entrega' }).waitFor();
  await requirementCard.locator('.priority-rationale').filter({ hasText: 'Es imprescindible para comprobar el recorrido principal.' }).waitFor();
  assert.equal(await requirementCard.locator('.requirement-priority span').innerText(), 'Must · imprescindible para la entrega');
  assert.equal(await requirementCard.locator('.priority-rationale').innerText(), 'Justificación: Es imprescindible para comprobar el recorrido principal.');
  await requirementCard.locator('.priority-disclosure summary').click();
  await requirementCard.getByLabel('Categoría de prioridad').selectOption('wont');
  await requirementCard.getByLabel('Justificación de esta prioridad').fill('Se deja fuera de esta entrega para limitar el alcance.');
  await requirementCard.getByRole('button', { name: 'Guardar prioridad' }).click();
  await requirementCard.locator('.requirement-priority span').filter({ hasText: "Won't · no en esta entrega" }).waitFor();
  await requirementCard.locator('.priority-rationale').filter({ hasText: 'Se deja fuera de esta entrega para limitar el alcance.' }).waitFor();
  assert.equal(await requirementCard.locator('.requirement-priority span').innerText(), "Won't · no en esta entrega");
  assert.equal(await requirementCard.locator('.priority-rationale').innerText(), 'Justificación: Se deja fuera de esta entrega para limitar el alcance.');
  await requirementCard.getByText(`Editar ${requirementIdLabel}`, { exact: true }).click();
  await requirementCard.getByLabel('Fuente de este proyecto').selectOption(savedSources[0].id);
  await requirementCard.getByLabel('Criterio de aceptación').fill('Dado un borrador, cuando se abre el proyecto, entonces conserva su identificador.');
  await requirementCard.getByRole('button', { name: 'Guardar cambios' }).click();
  await requirementCard.getByText('Listo para revisión', { exact: true }).waitFor();
  assert.equal(await requirementCard.locator('.criterion-review-status').count(), 0, 'no review status is shown until a review is requested');
  await requirementCard.getByText(`Editar ${requirementIdLabel}`, { exact: true }).click();
  await requirementCard.getByLabel('Este cambio modifica el significado del requisito').check();
  await requirementCard.getByRole('button', { name: 'Guardar cambios' }).click();
  await requirementCard.getByText('Pendiente de revisión', { exact: true }).waitFor();
  const staleCriterionRevision = await requirementCard.locator('.criterion-review-form input[name="revision"]').inputValue();
  const pendingCriterionEdit = await page.request.patch(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}`, {
    data: { statement: 'La aplicación conserva un borrador.', acceptanceCriterion: 'Dado un borrador revisado, cuando se abre, entonces conserva su identificador.' },
  });
  assert.equal(pendingCriterionEdit.status(), 200, 'ordinary criterion revisions must remain editable while review is pending');
  await page.reload();
  await requirementCard.getByText('Pendiente de revisión', { exact: true }).waitFor();
  const pendingContext = await browser.newContext({ viewport: { width: 320, height: 690 } });
  const reopenedPending = await pendingContext.newPage();
  await reopenedPending.goto(`${projectUrl}/requirements`, { waitUntil: 'networkidle' });
  const pendingRequirement = reopenedPending.locator(`#requirement-${requirementNumericId}`);
  await pendingRequirement.getByText('Pendiente de revisión', { exact: true }).waitFor();
  await pendingRequirement.locator('.requirement-evidence dd').filter({ hasText: 'Dado un borrador revisado, cuando se abre, entonces conserva su identificador.' }).waitFor();
  await pendingContext.close();
  const staleConfirmation = await page.request.put(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}/criterion-review`, { data: { revision: Number(staleCriterionRevision) } });
  assert.equal(staleConfirmation.status(), 409, 'an outdated review confirmation must not clear newer pending work');
  await requirementCard.getByRole('button', { name: 'Confirmar que revisé este criterio' }).click();
  await requirementCard.getByText('Criterio revisado', { exact: true }).waitFor();
  assert.equal(await requirementCard.locator('.requirement-heading strong').innerText(), requirementIdLabel, 'editing must preserve the database-generated requirement ID');
  assert.equal(await requirementCard.getByRole('link', { name: 'Guía de prueba', exact: true }).getAttribute('href'), `/projects/${createdProjectId}#source-${savedSources[0].id}`, 'the source reference must return to its in-project source');
  const traceQuestionResponses = await Promise.all([
    page.request.post(`${baseUrl}/api/projects/${createdProjectId}/questions`, { data: { prompt: '¿Qué dato de prueba falta?' } }),
    page.request.post(`${baseUrl}/api/projects/${createdProjectId}/questions`, { data: { prompt: '¿Qué equipo confirma el resultado?' } }),
  ]);
  assert.deepEqual(traceQuestionResponses.map((response) => response.status()), [201, 201]);
  const traceQuestions = await Promise.all(traceQuestionResponses.map((response) => response.json()));
  await page.reload();
  const questionLinksDetails = requirementCard.locator('.requirement-question-disclosure');
  await questionLinksDetails.locator('summary').click();
  const traceQuestionCheckboxes = traceQuestions.map((question) => requirementCard.locator(`#requirement-${requirementNumericId}-question-${question.id}`));
  await traceQuestionCheckboxes[0].check();
  await traceQuestionCheckboxes[1].check();
  await requirementCard.getByRole('button', { name: 'Guardar preguntas vinculadas' }).click();
  await requirementCard.getByRole('link', { name: '¿Qué dato de prueba falta? · abierta', exact: true }).waitFor();
  for (const question of traceQuestions) {
    assert.equal(await requirementCard.getByRole('link', { name: question.prompt }).getAttribute('href'), `/projects/${createdProjectId}#question-${question.id}`);
  }
  const invalidTraceRequests = await Promise.all([
    page.request.put(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}/questions`, { data: { questionIds: ['f47ac10b-58cc-4372-a567-0e02b3c4d479'] } }),
    page.request.put(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}/questions`, { data: { questionIds: [traceQuestions[0].id, traceQuestions[0].id] } }),
  ]);
  assert.deepEqual(invalidTraceRequests.map((response) => response.status()), [400, 400], 'unknown IDs and duplicate selections must be rejected');
  await page.reload();
  const preservedTraceRequirement = page.locator(`#requirement-${requirementNumericId}`);
  for (const question of traceQuestions) {
    assert.equal(await preservedTraceRequirement.getByRole('link', { name: question.prompt }).getAttribute('href'), `/projects/${createdProjectId}#question-${question.id}`, 'rejected replacements must preserve the existing links');
  }
  await preservedTraceRequirement.locator('.requirement-question-disclosure summary').click();
  await preservedTraceRequirement.locator(`#requirement-${requirementNumericId}-question-${traceQuestions[0].id}`).uncheck();
  await preservedTraceRequirement.getByRole('button', { name: 'Guardar preguntas vinculadas' }).click();
  await preservedTraceRequirement.getByRole('link', { name: '¿Qué dato de prueba falta? · abierta', exact: true }).waitFor({ state: 'detached' });
  await preservedTraceRequirement.getByRole('link', { name: '¿Qué equipo confirma el resultado? · abierta', exact: true }).waitFor();
  await requirementCard.getByText(`Editar ${requirementIdLabel}`, { exact: true }).click();
  await requirementCard.getByLabel('Enunciado del requisito').fill('La aplicación conserva el borrador y su evidencia.');
  await requirementCard.getByRole('button', { name: 'Guardar cambios' }).click();
  await requirementCard.locator('.requirement-statement').filter({ hasText: 'La aplicación conserva el borrador y su evidencia.' }).waitFor();
  await requirementCard.locator('.requirement-evidence dd').filter({ hasText: 'Dado un borrador revisado, cuando se abre, entonces conserva su identificador.' }).waitFor();

  const sourceOnlyDraftResponse = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/requirements`, { data: { statement: 'Draft with only source', sourceId: savedSources[0].id } });
  assert.equal(sourceOnlyDraftResponse.status(), 201);
  const sourceOnlyDraft = await sourceOnlyDraftResponse.json();
  const criterionOnlyDraftResponse = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/requirements`, { data: { statement: 'Draft with only criterion', acceptanceCriterion: 'Criterion without evidence' } });
  assert.equal(criterionOnlyDraftResponse.status(), 201);
  const criterionOnlyDraft = await criterionOnlyDraftResponse.json();
  await page.reload();
  await page.locator(`#requirement-${sourceOnlyDraft.id}`).getByText('Falta criterio y prioridad', { exact: true }).waitFor();
  await page.locator(`#requirement-${criterionOnlyDraft.id}`).getByText('Falta prioridad', { exact: true }).waitFor();
  const statementOnlyEdit = await page.request.patch(`${baseUrl}/api/projects/${createdProjectId}/requirements/${sourceOnlyDraft.id}`, { data: { statement: 'Updated source-only draft' } });
  assert.equal(statementOnlyEdit.status(), 200);
  assert.equal((await statementOnlyEdit.json()).sourceId, savedSources[0].id, 'omitting the source on a wording edit must preserve the reference');
  const explicitSourceClear = await page.request.patch(`${baseUrl}/api/projects/${createdProjectId}/requirements/${sourceOnlyDraft.id}`, { data: { statement: 'Updated source-only draft', sourceId: null } });
  assert.equal(explicitSourceClear.status(), 200);
  assert.equal((await explicitSourceClear.json()).sourceId, null, 'explicitly removing the source must clear the reference');

  await page.goto(projectUrl, { waitUntil: 'networkidle' });

  const invalidSource = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/sources`, { data: { title: 'Bad link', url: 'javascript:alert(1)' } });
  assert.equal(invalidSource.status(), 400, 'unsafe URL schemes must be rejected');
  const credentialSource = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/sources`, { data: { title: 'Bad link', url: 'https://user:secret@example.test/' } });
  assert.equal(credentialSource.status(), 400, 'embedded URL credentials must be rejected');
  const malformedSource = await page.request.post(`${baseUrl}/api/projects/not-a-uuid/sources`, { data: { title: 'Bad link', url: 'https://example.test/' } });
  assert.equal(malformedSource.status(), 400, 'malformed project IDs must be rejected for source writes');
  const absentSourceProject = await page.request.post(`${baseUrl}/api/projects/f47ac10b-58cc-4372-a567-0e02b2c3d479/sources`, { data: { title: 'Bad link', url: 'https://example.test/' } });
  assert.equal(absentSourceProject.status(), 404, 'unknown project IDs must not accept source writes');

  const secondProjectResponse = await page.request.post(`${baseUrl}/api/projects`, { data: { name: `Aislamiento ${randomUUID()}` } });
  assert.equal(secondProjectResponse.status(), 201);
  const secondProject = await secondProjectResponse.json();
  const foreignCriterionReview = await page.request.put(`${baseUrl}/api/projects/${secondProject.id}/requirements/${requirementNumericId}/criterion-review`, { data: { revision: 2 } });
  assert.equal(foreignCriterionReview.status(), 404, 'criterion review must not cross project boundaries');
  const isolatedSources = await page.request.get(`${baseUrl}/api/projects/${secondProject.id}/sources`);
  assert.deepEqual(await isolatedSources.json(), [], 'sources must remain scoped to their project');

  const invalidWrite = await page.request.post(`${baseUrl}/api/projects/not-a-uuid/questions`, { data: { prompt: 'Must not be stored' } });
  assert.equal(invalidWrite.status(), 400, 'malformed project IDs must be rejected');
  const absentProject = await page.request.post(`${baseUrl}/api/projects/f47ac10b-58cc-4372-a567-0e02b2c3d479/questions`, { data: { prompt: 'Must not be stored' } });
  assert.equal(absentProject.status(), 404, 'well-formed IDs for absent projects must not accept question writes');

  await page.getByLabel('¿Qué pregunta abierta quieres añadir?').fill('¿Qué evidencia sintética hace falta?');
  await page.getByRole('button', { name: 'Añadir pregunta' }).click();
  await page.getByRole('region', { name: 'Preguntas abiertas' }).getByText('¿Qué evidencia sintética hace falta?', { exact: true }).waitFor();
  const projectState = await (await page.request.get(`${baseUrl}/api/projects/${createdProjectId}`)).json();
  const question = projectState.questions.find(({ prompt }) => prompt === '¿Qué evidencia sintética hace falta?');
  assert.ok(question, 'the question created for the note scenario must be found by its prompt');
  assert.equal(question.status, 'open', 'the linked question must remain explicitly open');
  await page.getByLabel('Escribe una nota').fill('Registrar el hallazgo sintético para revisarlo después.');
  await page.getByLabel('Fuente relacionada').selectOption(savedSources[0].id);
  await page.getByLabel('Pregunta relacionada').selectOption(question.id);
  await page.getByRole('button', { name: 'Guardar nota' }).click();
  await page.getByText('Registrar el hallazgo sintético para revisarlo después.').waitFor();
  const questionLinkedToRequirement = await page.request.put(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}/questions`, {
    data: { questionIds: [traceQuestions[1].id, question.id] },
  });
  assert.equal(questionLinkedToRequirement.status(), 200, 'resolved questions remain selectable in requirement evidence links');
  const blankResolution = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/questions/${question.id}/resolution`, { data: { answer: '   ' } });
  assert.equal(blankResolution.status(), 400, 'blank answers must not resolve a question');
  const malformedResolutionId = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/questions/not-a-uuid/resolution`, { data: { answer: 'Answer' } });
  assert.equal(malformedResolutionId.status(), 400, 'malformed question IDs must be rejected');
  const crossProjectResolution = await page.request.post(`${baseUrl}/api/projects/${secondProject.id}/questions/${question.id}/resolution`, { data: { answer: 'Answer' } });
  assert.equal(crossProjectResolution.status(), 404, 'a question from another project must not be resolved');
  const answer = 'El equipo confirmó el resultado con la evidencia de prueba.';
  const openQuestionCard = page.locator(`#question-${question.id}`);
  await openQuestionCard.getByText('Resolver pregunta', { exact: true }).click();
  await openQuestionCard.getByLabel('Registrar respuesta').fill(answer);
  await openQuestionCard.getByRole('button', { name: 'Guardar y resolver' }).click();
  await page.getByRole('region', { name: 'Preguntas resueltas' }).getByText(answer, { exact: true }).waitFor();
  const repeatResolution = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/questions/${question.id}/resolution`, { data: { answer: 'No sobrescribir' } });
  assert.equal(repeatResolution.status(), 409, 'a repeated resolution must not overwrite the saved answer');
  const resolvedState = await (await page.request.get(`${baseUrl}/api/projects/${createdProjectId}`)).json();
  const resolvedQuestion = resolvedState.questions.find(({ id }) => id === question.id);
  assert.equal(resolvedQuestion.status, 'resolved');
  assert.equal(resolvedQuestion.answer, answer);
  const retainResolvedTrace = await page.request.put(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}/questions`, {
    data: { questionIds: [traceQuestions[1].id, question.id] },
  });
  assert.equal(retainResolvedTrace.status(), 200, 'saving updated trace selections must also accept an already resolved same-project question');
  assert.ok(Number.isFinite(Date.parse(resolvedQuestion.resolvedAt)), 'the saved resolution timestamp must be an ISO date');
  assert.equal(resolvedState.questions.filter(({ status }) => status === 'open').length, 2, 'the other open questions must remain pending');
  const standaloneNote = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/notes`, { data: { body: 'Nota independiente sin referencias.' } });
  assert.equal(standaloneNote.status(), 201, 'notes without references must be accepted');

  const foreignSourceResponse = await page.request.post(`${baseUrl}/api/projects/${secondProject.id}/sources`, { data: { title: 'Fuente ajena', url: 'https://example.test/otra' } });
  assert.equal(foreignSourceResponse.status(), 201);
  const foreignSource = await foreignSourceResponse.json();
  const foreignQuestionResponse = await page.request.post(`${baseUrl}/api/projects/${secondProject.id}/questions`, { data: { prompt: 'Pregunta de otro proyecto' } });
  assert.equal(foreignQuestionResponse.status(), 201);
  const foreignQuestion = await foreignQuestionResponse.json();
  const foreignRequirementSource = await page.request.patch(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}`, {
    data: { statement: 'No debe guardar una fuente ajena', sourceId: foreignSource.id, acceptanceCriterion: 'No debe guardar el criterio' },
  });
  assert.equal(foreignRequirementSource.status(), 400, 'a requirement cannot link a source from another project');
  const foreignProjectRequirementEdit = await page.request.patch(`${baseUrl}/api/projects/${secondProject.id}/requirements/${requirementNumericId}`, {
    data: { statement: 'No debe actualizar un requisito ajeno' },
  });
  assert.equal(foreignProjectRequirementEdit.status(), 404, 'a requirement update outside its project must be rejected');
  const foreignProjectPriority = await page.request.put(`${baseUrl}/api/projects/${secondProject.id}/requirements/${requirementNumericId}/priority`, {
    data: { category: 'must', rationale: 'No debe priorizar un requisito de otro proyecto' },
  });
  assert.equal(foreignProjectPriority.status(), 404, 'a priority update outside its project must be rejected');
  const foreignSourceNote = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/notes`, { data: { body: 'No guardar', sourceId: foreignSource.id } });
  assert.equal(foreignSourceNote.status(), 400, 'a source from another project must be rejected');
  const foreignQuestionNote = await page.request.post(`${baseUrl}/api/projects/${createdProjectId}/notes`, { data: { body: 'No guardar', questionId: foreignQuestion.id } });
  assert.equal(foreignQuestionNote.status(), 400, 'a question from another project must be rejected');
  await creator.close();

  const freshContext = await browser.newContext({ viewport: { width: 320, height: 690 } });
  const reopened = await freshContext.newPage();
  await reopened.goto(baseUrl, { waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(reopened, 320, 690);
  await reopened.getByRole('heading', { name: 'Tus proyectos', level: 1 }).waitFor();
  const reopenedRow = reopened.locator('.project-row').filter({ has: reopened.getByText(name, { exact: true }) });
  await reopenedRow.waitFor();
  assert.equal(await reopenedRow.locator('.project-question-count').innerText(), '2 abiertas', 'the project list must exclude the resolved question after reopening');
  assert.equal(await reopenedRow.locator('.project-question-count').getAttribute('aria-label'), '2 preguntas abiertas', 'the accessible count must describe only open questions');
  await reopened.getByRole('link', { name: new RegExp(name) }).and(reopenedRow).click();
  await reopened.waitForURL(projectUrl);
  await assertNoHorizontalOverflow(reopened, 320, 690);
  await reopened.getByRole('link', { name: 'Ver requisitos del proyecto' }).click();
  await reopened.waitForURL(`${projectUrl}/requirements`);
  await assertNoHorizontalOverflow(reopened, 320, 690);
  const persistedRequirement = reopened.locator('.requirement-item').filter({ hasText: 'La aplicación conserva el borrador y su evidencia.' });
  await persistedRequirement.waitFor();
  assert.equal(await persistedRequirement.locator('.requirement-heading strong').innerText(), requirementIdLabel, 'the requirement ID must persist in a fresh browser context');
  await persistedRequirement.locator('.requirement-evidence dd').filter({ hasText: 'Dado un borrador revisado, cuando se abre, entonces conserva su identificador.' }).waitFor();
  await persistedRequirement.getByText('Criterio revisado', { exact: true }).waitFor();
  assert.equal(await persistedRequirement.getByRole('link', { name: /¿Qué dato de prueba falta\? · abierta/ }).count(), 0, 'the explicitly unlinked question must stay unlinked after reopening');
  assert.equal(await persistedRequirement.getByRole('link', { name: /¿Qué equipo confirma el resultado\? · abierta/ }).getAttribute('href'), `/projects/${createdProjectId}#question-${traceQuestions[1].id}`);
  assert.equal(await persistedRequirement.getByRole('link', { name: /¿Qué evidencia sintética hace falta\? · resuelta/ }).getAttribute('href'), `/projects/${createdProjectId}#question-${question.id}`, 'resolved question links must persist after reopening');
  const traceQuestionStates = await (await reopened.request.get(`${baseUrl}/api/projects/${createdProjectId}`)).json();
  assert.ok(traceQuestions.every(({ id }) => traceQuestionStates.questions.some((question) => question.id === id && question.status === 'open')), 'trace links must not answer or close their questions');
  assert.equal(await persistedRequirement.locator('.requirement-priority span').innerText(), "Won't · no en esta entrega", 'the latest priority must persist in a fresh browser context');
  assert.equal(await persistedRequirement.locator('.priority-rationale').innerText(), 'Justificación: Se deja fuera de esta entrega para limitar el alcance.');
  const unprioritizedDraft = reopened.locator(`#requirement-${criterionOnlyDraft.id}`);
  await unprioritizedDraft.waitFor();
  assert.equal(await unprioritizedDraft.locator('.requirement-priority span').innerText(), 'Sin priorizar', 'other drafts must remain unprioritized');
  assert.equal(await persistedRequirement.getByRole('link', { name: 'Guía de prueba', exact: true }).getAttribute('href'), `/projects/${createdProjectId}#source-${savedSources[0].id}`);
  const pendingForReport = await reopened.request.patch(`${baseUrl}/api/projects/${createdProjectId}/requirements/${requirementNumericId}`, {
    data: { statement: 'La aplicación conserva el borrador y su evidencia.', meaningChanged: true },
  });
  assert.equal(pendingForReport.status(), 200, 'a declared change must create new pending review for the report');
  await reopened.goto(`${projectUrl}/requirements`, { waitUntil: 'networkidle' });
  await reopened.getByRole('link', { name: 'Exportar PDF', exact: true }).click();
  await reopened.waitForURL(`${projectUrl}/requirements/export`);
  await reopened.getByRole('heading', { name, level: 1 }).waitFor();
  const contextReturnLink = reopened.getByRole('link', { name: 'Editar contexto del proyecto', exact: true });
  assert.equal(await contextReturnLink.getAttribute('href'), `/projects/${createdProjectId}#project-context`);
  await assertNoHorizontalOverflow(reopened, 320, 690);
  const exportReport = reopened.locator('.export-report');
  await exportReport.getByText('Problema más reciente para el informe.', { exact: true }).waitFor();
  assert.equal(await exportReport.getByText('Aún no definido', { exact: true }).count(), 1, 'the report must use the latest cleared group context');
  await reopened.emulateMedia({ media: 'print' });
  assert.equal(await reopened.locator('.export-navigation').evaluate((element) => getComputedStyle(element).display), 'none', 'the report context link must not appear in print');
  await reopened.emulateMedia({ media: 'screen' });
  await exportReport.getByRole('heading', { name: 'REQ-001', exact: true }).waitFor();
  const exportedRequirement = exportReport.locator('.export-requirement').filter({ has: reopened.getByRole('heading', { name: requirementIdLabel, exact: true }) });
  await exportedRequirement.locator('.export-fields dd').filter({ hasText: /Pendiente de revisión · revisión [1-9][0-9]*/ }).waitFor();
  await exportedRequirement.locator('.export-fields dd').filter({ hasText: "Won't · no en esta entrega" }).waitFor();
  await exportedRequirement.locator('.export-rationale').filter({ hasText: 'Se deja fuera de esta entrega para limitar el alcance.' }).waitFor();
  assert.ok(await exportReport.getByText('Sin priorizar', { exact: true }).count() >= 1, 'unprioritized drafts must remain explicit');
  await exportReport.getByText('Borrador · falta criterio y prioridad', { exact: true }).first().waitFor();
  await exportedRequirement.getByRole('link', { name: 'Guía de prueba', exact: true }).waitFor();
  assert.equal(await exportReport.getByText('https://example.test/guia', { exact: true }).count(), 2, 'the saved source URL must be readable in the requirement and reference list');
  for (const linkedQuestion of [traceQuestions[1], question]) {
    const reportQuestionLink = exportReport.getByRole('link', { name: new RegExp(linkedQuestion.prompt) });
    assert.equal(await reportQuestionLink.getAttribute('href'), `#export-question-${linkedQuestion.id}`);
    await reopened.locator(`#export-question-${linkedQuestion.id}`).waitFor();
  }
  await exportReport.locator(`#export-question-${question.id}`).getByText(`Respuesta registrada: ${answer}`, { exact: true }).waitFor();
  assert.equal(await exportReport.getByText('Pregunta de otro proyecto', { exact: true }).count(), 0, 'another project question must not appear in the report');
  await reopened.evaluate(() => { window.print = () => { window.__exportPrintCalled = true; }; });
  await reopened.getByRole('button', { name: 'Imprimir o guardar PDF', exact: true }).click();
  assert.equal(await reopened.evaluate(() => window.__exportPrintCalled), true, 'the export action must synchronously invoke window.print');
  await reopened.emulateMedia({ media: 'print' });
  assert.equal(await reopened.locator('.topbar').evaluate((element) => getComputedStyle(element).display), 'none', 'app navigation must be hidden for print');
  assert.equal(await reopened.locator('.print-report-controls').evaluate((element) => getComputedStyle(element).display), 'none', 'print controls must be hidden for print');
  assert.equal(await reopened.locator('.export-report').evaluate((element) => getComputedStyle(element).backgroundColor), 'rgb(255, 255, 255)', 'the printed report must use a light background');
  const malformedExport = await reopened.request.get(`${baseUrl}/projects/not-a-uuid/requirements/export`);
  assert.equal(malformedExport.status(), 404, 'malformed project IDs must not serve a report');
  const absentExport = await reopened.request.get(`${baseUrl}/projects/f47ac10b-58cc-4372-a567-0e02b2c3d479/requirements/export`);
  assert.equal(absentExport.status(), 404, 'unknown projects must not serve a report');
  await reopened.emulateMedia({ media: 'screen' });
  await reopened.goto(projectUrl, { waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(reopened, 320, 690);
  await reopened.getByRole('region', { name: 'Preguntas resueltas' }).getByText('¿Qué evidencia sintética hace falta?', { exact: true }).waitFor();
  const reopenedQuestion = reopened.locator(`#question-${question.id}`);
  await reopenedQuestion.waitFor();
  await reopenedQuestion.getByText('RESUELTA', { exact: true }).waitFor();
  assert.equal(await reopenedQuestion.getByText(answer, { exact: true }).count(), 1, 'the answer must persist after reopening');
  const reopenedNote = reopened.getByText('Registrar el hallazgo sintético para revisarlo después.');
  await reopenedNote.waitFor();
  const sourceAnchor = reopened.getByRole('link', { name: 'Ir a la fuente vinculada' });
  const questionAnchor = reopened.getByRole('link', { name: 'Ir a la pregunta vinculada' });
  assert.equal(await sourceAnchor.getAttribute('href'), `/projects/${createdProjectId}#source-${savedSources[0].id}`, 'the source link must be an in-project actionable anchor');
  assert.equal(await questionAnchor.getAttribute('href'), `/projects/${createdProjectId}#question-${question.id}`, 'the question link must be an in-project actionable anchor');
  await reopened.getByText('Nota independiente sin referencias.').waitFor();
  const reopenedSource = reopened.getByRole('link', { name: 'Guía de prueba', exact: true });
  await reopenedSource.waitFor();
  assert.equal(await reopenedSource.getAttribute('href'), 'https://example.test/guia', 'the source reference must reopen without navigating to it');
  await assertNoHorizontalOverflow(reopened, 390, 844);
  await reopened.setViewportSize({ width: 1440, height: 900 });
  await assertNoHorizontalOverflow(reopened, 1440, 900);
  await reopened.goto(baseUrl, { waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(reopened, 1440, 900);
  await reopened.getByRole('heading', { name: 'Tus proyectos', level: 1 }).waitFor();
  const persistedRow = reopened.locator('.project-row').filter({ has: reopened.getByText(name, { exact: true }) });
  assert.equal(await persistedRow.locator('.project-question-count').innerText(), '2 abiertas', 'the open-question count must remain correct on the desktop project list');
  assert.equal(await reopened.getByLabel('Nombre del proyecto').count(), 0, 'the reopened project list must not contain creation fields');
  console.log('PASS: mobile hierarchy, responsive layout, optional context, project/question/source/note/requirement persistence, requirement-to-question trace links and explicit unlinking, MoSCoW priority and rationale, requirement ID stability and completeness flags, project isolation, same-project links, link safety, and route validation');
  await freshContext.close();
} finally {
  await browser.close();
}
