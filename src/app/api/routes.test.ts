import assert from 'node:assert/strict';
import test from 'node:test';
import { GET as getProjects, POST as postProject } from './projects/route.ts';
import { GET as getProject, PATCH as patchProject, DELETE as deleteProjectRoute } from './projects/[id]/route.ts';
import { POST as resolveQuestion, DELETE as reopenQuestion } from './projects/[id]/questions/[questionId]/resolution/route.ts';
import { PATCH as patchQuestion, DELETE as deleteQuestionRoute } from './projects/[id]/questions/[questionId]/route.ts';
import { PATCH as patchSource, DELETE as deleteSourceRoute } from './projects/[id]/sources/[sourceId]/route.ts';
import { PATCH as patchNote, DELETE as deleteNoteRoute } from './projects/[id]/notes/[noteId]/route.ts';
import { POST as postRequirement } from './projects/[id]/requirements/route.ts';
import { DELETE as deleteRequirementRoute } from './projects/[id]/requirements/[requirementId]/route.ts';
import { PUT as putPriority } from './projects/[id]/requirements/[requirementId]/priority/route.ts';
import { PUT as putRequirementBlocks } from './projects/[id]/requirements/[requirementId]/blocks/route.ts';
import { GET as getAttachmentsRoute, POST as postAttachmentRoute } from './projects/[id]/attachments/route.ts';
import { GET as getAttachmentBinaryRoute, DELETE as deleteAttachmentRoute } from './projects/[id]/attachments/[attachmentId]/route.ts';
import { GET as getExportRoute } from './projects/[id]/export/route.ts';
import { PUT as renameProjectRoute } from './projects/[id]/name/route.ts';
import { PUT as putTemplateRoute } from './projects/[id]/template/route.ts';
import { PUT as putGlossaryRoute } from './projects/[id]/glossary/route.ts';
import { PUT as putProjectGovernanceRoute } from './projects/[id]/governance/route.ts';
import { PUT as putReqGovernanceRoute } from './projects/[id]/requirements/[requirementId]/governance/route.ts';

const VALID_UUID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const SECOND_UUID = '550e8400-e29b-41d4-a716-446655440000';

function jsonRequest(body: unknown, method = 'POST'): Request {
  return new Request('http://127.0.0.1/api/test', {
    method,
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

async function withNoDatabaseUrl(fn: () => Promise<void>) {
  const previous = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    await fn();
  } finally {
    if (previous !== undefined) process.env.DATABASE_URL = previous;
  }
}

test('POST /api/projects rejects malformed JSON and blank names with 400', async () => {
  const malformed = await postProject(jsonRequest('{broken json'));
  assert.equal(malformed.status, 400);
  assert.match((await malformed.json()).error, /JSON válido/);

  const blank = await postProject(jsonRequest({ name: '   ' }));
  assert.equal(blank.status, 400);
  assert.match((await blank.json()).error, /nombre del proyecto/i);
});

test('GET and POST /api/projects return 503 when storage is unavailable', async () => {
  await withNoDatabaseUrl(async () => {
    const listResponse = await getProjects();
    assert.equal(listResponse.status, 503);

    const createResponse = await postProject(jsonRequest({ name: 'Proyecto válido' }));
    assert.equal(createResponse.status, 503);
  });
});

test('GET and PATCH /api/projects/[id] reject invalid UUIDs, malformed JSON, and empty patches with 400', async () => {
  const badGet = await getProject(new Request('http://127.0.0.1/api/projects/bad'), {
    params: Promise.resolve({ id: 'not-a-uuid' }),
  });
  assert.equal(badGet.status, 400);

  const badPatchId = await patchProject(jsonRequest({ problem: 'x' }, 'PATCH'), {
    params: Promise.resolve({ id: 'not-a-uuid' }),
  });
  assert.equal(badPatchId.status, 400);

  const badPatchJson = await patchProject(jsonRequest('{broken', 'PATCH'), {
    params: Promise.resolve({ id: VALID_UUID }),
  });
  assert.equal(badPatchJson.status, 400);

  const emptyPatch = await patchProject(jsonRequest({ name: 'ignored' }, 'PATCH'), {
    params: Promise.resolve({ id: VALID_UUID }),
  });
  assert.equal(emptyPatch.status, 400);
});

test('POST /api/projects/[id]/questions/[questionId]/resolution validates IDs, JSON, and answer', async () => {
  const badProjectId = await resolveQuestion(jsonRequest({ answer: 'Sí' }), {
    params: Promise.resolve({ id: 'bad', questionId: SECOND_UUID }),
  });
  assert.equal(badProjectId.status, 400);

  const badQuestionId = await resolveQuestion(jsonRequest({ answer: 'Sí' }), {
    params: Promise.resolve({ id: VALID_UUID, questionId: 'bad' }),
  });
  assert.equal(badQuestionId.status, 400);

  const badJson = await resolveQuestion(jsonRequest('{broken'), {
    params: Promise.resolve({ id: VALID_UUID, questionId: SECOND_UUID }),
  });
  assert.equal(badJson.status, 400);

  const blankAnswer = await resolveQuestion(jsonRequest({ answer: '   ' }), {
    params: Promise.resolve({ id: VALID_UUID, questionId: SECOND_UUID }),
  });
  assert.equal(blankAnswer.status, 400);
});

test('POST /api/projects/[id]/requirements validates route ID and statement', async () => {
  const badId = await postRequirement(jsonRequest({ statement: 'Debe guardar datos.' }), {
    params: Promise.resolve({ id: 'bad' }),
  });
  assert.equal(badId.status, 400);

  const blankStatement = await postRequirement(jsonRequest({ statement: '   ' }), {
    params: Promise.resolve({ id: VALID_UUID }),
  });
  assert.equal(blankStatement.status, 400);
});

test('PUT /api/projects/[id]/requirements/[requirementId]/priority validates IDs, category, and rationale', async () => {
  const badReqId = await putPriority(jsonRequest({ category: 'must', rationale: 'Core' }, 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID, requirementId: '0' }),
  });
  assert.equal(badReqId.status, 400);

  const badCategory = await putPriority(jsonRequest({ category: 'later', rationale: 'Core' }, 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID, requirementId: '1' }),
  });
  assert.equal(badCategory.status, 400);

  const blankRationale = await putPriority(jsonRequest({ category: 'must', rationale: '   ' }, 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID, requirementId: '1' }),
  });
  assert.equal(blankRationale.status, 400);
});

test('CRUD DELETE/PATCH and reopen endpoints validate IDs and payloads with 400', async () => {
  assert.equal((await deleteProjectRoute(new Request('http://127.0.0.1/api/projects/bad'), {
    params: Promise.resolve({ id: 'bad' }),
  })).status, 400);

  assert.equal((await reopenQuestion(new Request('http://127.0.0.1/api/test'), {
    params: Promise.resolve({ id: VALID_UUID, questionId: 'bad' }),
  })).status, 400);

  assert.equal((await patchQuestion(jsonRequest({ prompt: '  ' }, 'PATCH'), {
    params: Promise.resolve({ id: VALID_UUID, questionId: SECOND_UUID }),
  })).status, 400);

  assert.equal((await deleteQuestionRoute(new Request('http://127.0.0.1/api/test'), {
    params: Promise.resolve({ id: 'bad', questionId: SECOND_UUID }),
  })).status, 400);

  assert.equal((await patchSource(jsonRequest({ title: 'Guía', url: 'javascript:alert(1)' }, 'PATCH'), {
    params: Promise.resolve({ id: VALID_UUID, sourceId: SECOND_UUID }),
  })).status, 400);

  assert.equal((await deleteSourceRoute(new Request('http://127.0.0.1/api/test'), {
    params: Promise.resolve({ id: VALID_UUID, sourceId: 'bad' }),
  })).status, 400);

  assert.equal((await patchNote(jsonRequest({ body: ' ' }, 'PATCH'), {
    params: Promise.resolve({ id: VALID_UUID, noteId: SECOND_UUID }),
  })).status, 400);

  assert.equal((await deleteNoteRoute(new Request('http://127.0.0.1/api/test'), {
    params: Promise.resolve({ id: VALID_UUID, noteId: 'bad' }),
  })).status, 400);

  assert.equal((await deleteRequirementRoute(new Request('http://127.0.0.1/api/test'), {
    params: Promise.resolve({ id: VALID_UUID, requirementId: '0' }),
  })).status, 400);
});

test('GET /api/projects/[id]/export rejects invalid IDs and unsupported formats with 400', async () => {
  assert.equal((await getExportRoute(new Request('http://127.0.0.1/api/projects/bad/export?format=md'), {
    params: Promise.resolve({ id: 'bad' }),
  })).status, 400);

  assert.equal((await getExportRoute(new Request(`http://127.0.0.1/api/projects/${VALID_UUID}/export?format=xml`), {
    params: Promise.resolve({ id: VALID_UUID }),
  })).status, 400);
});

test('PUT /api/projects/[id]/name validates ID, JSON, and nonblank project name', async () => {
  assert.equal((await renameProjectRoute(jsonRequest({ name: 'Nuevo nombre' }, 'PUT'), {
    params: Promise.resolve({ id: 'bad' }),
  })).status, 400);

  assert.equal((await renameProjectRoute(jsonRequest('{broken', 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID }),
  })).status, 400);

  assert.equal((await renameProjectRoute(jsonRequest({ name: '   ' }, 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID }),
  })).status, 400);
});

test('PUT /api/projects/[id]/requirements/[requirementId]/blocks validates IDs and payload with 400', async () => {
  assert.equal((await putRequirementBlocks(jsonRequest({ measurements: [] }, 'PUT'), {
    params: Promise.resolve({ id: 'bad', requirementId: '1' }),
  })).status, 400);

  assert.equal((await putRequirementBlocks(jsonRequest({}, 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID, requirementId: '1' }),
  })).status, 400);
});

test('attachment routes validate IDs, file presence, MIME type (blocking SVG), and size', async () => {
  assert.equal((await getAttachmentsRoute(new Request('http://127.0.0.1/api/test'), {
    params: Promise.resolve({ id: 'bad' }),
  })).status, 400);

  assert.equal((await getAttachmentBinaryRoute(new Request('http://127.0.0.1/api/test'), {
    params: Promise.resolve({ id: VALID_UUID, attachmentId: 'bad' }),
  })).status, 400);

  assert.equal((await deleteAttachmentRoute(new Request('http://127.0.0.1/api/test'), {
    params: Promise.resolve({ id: VALID_UUID, attachmentId: 'bad' }),
  })).status, 400);

  const svgForm = new FormData();
  svgForm.append('file', new File(['<svg><script>alert(1)</script></svg>'], 'evil.svg', { type: 'image/svg+xml' }));
  const svgRes = await postAttachmentRoute(
    new Request(`http://127.0.0.1/api/projects/${VALID_UUID}/attachments`, { method: 'POST', body: svgForm }),
    { params: Promise.resolve({ id: VALID_UUID }) },
  );
  assert.equal(svgRes.status, 400);

  const emptyForm = new FormData();
  emptyForm.append('file', new File([], 'empty.png', { type: 'image/png' }));
  const emptyRes = await postAttachmentRoute(
    new Request(`http://127.0.0.1/api/projects/${VALID_UUID}/attachments`, { method: 'POST', body: emptyForm }),
    { params: Promise.resolve({ id: VALID_UUID }) },
  );
  assert.equal(emptyRes.status, 400);
});

test('PUT template and glossary routes validate IDs and payloads with 400', async () => {
  assert.equal((await putTemplateRoute(jsonRequest({ domain: 'architecture' }, 'PUT'), {
    params: Promise.resolve({ id: 'bad' }),
  })).status, 400);

  assert.equal((await putTemplateRoute(jsonRequest({}, 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID }),
  })).status, 400);

  assert.equal((await putGlossaryRoute(jsonRequest({ terms: [] }, 'PUT'), {
    params: Promise.resolve({ id: 'bad' }),
  })).status, 400);

  assert.equal((await putGlossaryRoute(jsonRequest({ terms: [{ term: '', definition: 'x' }] }, 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID }),
  })).status, 400);
});

test('PUT governance routes validate IDs and payloads with 400', async () => {
  assert.equal((await putProjectGovernanceRoute(jsonRequest({}, 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID }),
  })).status, 400);

  assert.equal((await putReqGovernanceRoute(jsonRequest({ lifecycleState: 'bad' }, 'PUT'), {
    params: Promise.resolve({ id: VALID_UUID, requirementId: '1' }),
  })).status, 400);
});

test('project sub-routes reject unauthenticated requests with 401 when REQUIRE_AUTH=true', async () => {
  const previous = process.env.REQUIRE_AUTH;
  process.env.REQUIRE_AUTH = 'true';
  try {
    const p = { params: Promise.resolve({ id: VALID_UUID }) };
    const pr = { params: Promise.resolve({ id: VALID_UUID, requirementId: '1' }) };
    const pq = { params: Promise.resolve({ id: VALID_UUID, questionId: SECOND_UUID }) };
    const pa = { params: Promise.resolve({ id: VALID_UUID, attachmentId: SECOND_UUID }) };
    const responses = await Promise.all([
      postRequirement(jsonRequest({ statement: 'El sistema debe registrar reservas.' }), p),
      deleteRequirementRoute(new Request('http://127.0.0.1/x', { method: 'DELETE' }), pr),
      putPriority(jsonRequest({ category: 'must', rationale: 'Clave.' }, 'PUT'), pr),
      deleteQuestionRoute(new Request('http://127.0.0.1/x', { method: 'DELETE' }), pq),
      reopenQuestion(new Request('http://127.0.0.1/x', { method: 'DELETE' }), pq),
      getAttachmentsRoute(new Request('http://127.0.0.1/x'), p),
      getAttachmentBinaryRoute(new Request('http://127.0.0.1/x'), pa),
      deleteAttachmentRoute(new Request('http://127.0.0.1/x', { method: 'DELETE' }), pa),
      renameProjectRoute(jsonRequest({ name: 'Otro nombre' }, 'PUT'), p),
      putGlossaryRoute(jsonRequest({ terms: [] }, 'PUT'), p),
    ]);
    assert.deepEqual(responses.map((r) => r.status), responses.map(() => 401));
  } finally {
    if (previous === undefined) delete process.env.REQUIRE_AUTH;
    else process.env.REQUIRE_AUTH = previous;
  }
});
