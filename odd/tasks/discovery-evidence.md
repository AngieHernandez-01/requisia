# Preserve project evidence

## Objective and scope

Finish the evidence-capture portion of FR-02 in the responsive Spanish discovery workspace. Students must be able to return to the origin of a decision without inventing answers. Do not include external fetching, real third-party data, accounts, prioritization, or PDF in this work unit.

## Tasks

- [ ] **EVID-01 — Save and reopen project source references.** Delegated direct: separate validation, database migration, project-scoped API, interface, and tests. Save a title and HTTP(S) URL with a stable ID. Reject malformed URLs, embedded credentials, and unknown project IDs; links are user-initiated and never fetched by the application. Preserve the current questions, API response contracts, and dark responsive workspace.
- [ ] **EVID-02 — Capture notes linked to evidence.** Delegated direct: validation, additive PostgreSQL constraints, project-scoped API, Spanish UI, and tests. Save a note by itself or link it to an existing source and/or open question in the same project. Reopening preserves the note and links; the question remains open. Foreign-project and missing references are rejected. Keep EVID-01 data and response shapes unchanged. This completes the FR-02 acceptance scenario.

## Verification and delivery

- Strict TDD from project instructions. Focused runner: `node --test src/features/discovery/web.test.ts`. Observe RED for valid reference normalization and unsafe-link rejection before source implementation. Then run the full `npm test`, `npm run typecheck`, `npm run build`, and Chromium E2E with disposable PostgreSQL.
- Integration checks: add a synthetic link without opening it, reopen in a fresh browser context, verify it belongs to the correct project, reject invalid IDs and links, and preserve question persistence and current mobile reflow.
- Migration is additive. Roll back this work by reverting its feature-specific code and migration before deployment; preserve earlier pending work and existing questions. No remote operation or new dependency.
- Delivery strategy: `ask-on-risk`. Forecast for EVID-01: about 340 authored changed lines; for EVID-02: about 300. Earlier web work already exceeds the accumulated review budget; the delivery slicing decision is unresolved. Do not mix the verified dark redesign and evidence code in a commit, or push or publish.

## EVID-01 evidence

- RED: the focused validation suite failed before the parser existed. GREEN: focused unit suite, full unit suite, typecheck, and production build passed.
- Chromium against a fresh isolated database preserved the source URL and open question in a new context. Invalid link/ID inputs were rejected. Upgrade from the previous migration preserved the existing seeded open question.
- The files are applied locally; the item stays unchecked until a work-unit commit can be made after the delivery slicing decision.

## EVID-02 checks

- Strict TDD from project instructions: RED on missing/invalid note parser before production change, then GREEN and refactor with `node --test src/features/discovery/web.test.ts`; also run unit, typecheck, build and browser checks.
- Browser full scenario: create a source, open question and note with both links; reopen in a new context and verify links, note text and the question remains open. Validate forged cross-project source and question associations and independent notes. Check no horizontal overflow at 320 px.
- Verify upgrade from the EVID-01 database preserves a source and question, and that database constraints reject same-ID links belonging to another project. No external fetches, public deploy, or dependencies.

## EVID-02 evidence

- RED: focused tests failed before the note parser existed. GREEN: 11 unit cases, typecheck, production build and Chromium E2E passed.
- The browser preserved a saved note with both links in a new session; its linked question remained open. Standalone notes and public API error paths were covered. The additive upgrade preserved prior records, and direct PostgreSQL writes to cross-project references failed.
- Source changes are applied locally. Both items stay unchecked pending the same work-unit commit slicing decision. Next product slice: FR-03 drafts with stable IDs and visible gaps.
