# Trace requirements to open questions

## Objective

Implement FR-05: show why a requirement exists and let the student follow the source and relevant open project questions without guessing answers. The existing single acceptance criterion is part of its parent requirement and uses the same evidence links; no independent criterion entity or duplicate links.

## Work unit

- [ ] **TRACE-01 — Save and follow project question links.** Delegated direct: choose zero or more existing open questions in the requirement workspace, save the selection explicitly, and render links to the original questions. The source remains visible alongside the criterion and linked questions. Wording edits and MoSCoW updates must not alter trace links. Unlinking is explicit via updating the selection. Existing records have no default links. Project scope is enforced by the API and composite database foreign keys; duplicates must not create extra rows. No automatic answers, review workflow, export, or new external access.

## Verification and delivery

- Strict TDD per project instructions: observe RED with `node --test src/features/discovery/web.test.ts` for valid and rejected question-link payloads before implementation; then run unit tests, typecheck, build and Chromium E2E.
- Browser: link two open questions to a requirement with a source and criterion, edit wording independently, reopen in a fresh context, and navigate the source and question anchors. The questions remain open. Verify explicit unlink and rejection of missing/foreign references without altering the saved links. Include mobile layout.
- PostgreSQL: fresh install and upgrade from PRIO-01 preserve requirements, decisions, and all earlier evidence; no automatic trace links. Direct SQL must reject cross-project requirement/question pairs and duplicates.
- Forecast: about 430 authored lines; generated artifacts excluded. Prior work exceeds the accumulated review budget; `ask-on-risk` slicing is unresolved. Keep the verified changes local without commit, push or publish. Rollback boundary is this feature and its additive migration only.

## TRACE-01 evidence

- RED: focused tests failed before the question-link parser existed. GREEN: 15 unit cases, typecheck, production build, and Chromium E2E passed.
- Verified linked questions, the source and criterion after wording edits and reopening, anchor navigation, explicit unlink, open question state, and foreign references rejected. PostgreSQL rejected cross-project and duplicate links; upgrade preserved prior evidence and priority without creating any automatic links.
- Applied locally; the work unit stays unchecked pending the same commit-slicing decision. Next product slice: FR-06 declared meaning-change review.
