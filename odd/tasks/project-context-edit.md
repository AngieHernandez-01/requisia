# Complete a project's context after creation

## Objective

Students can start from a name, then add or correct the problem and affected groups as they learn. The printable report must clearly lead back to data entry and use the saved update. Do not seed actual user work, change project names, or introduce publishing/account features.

## Work unit

- [ ] **CONTEXT-01 — Edit the existing project context.** Delegated direct: add an accessible Spanish edit flow within the existing project's Contexto panel. Prefill saved values, keep both fields optional, and allow an explicit clear. Keep the ID/name and all evidence, requirements, and decisions unchanged. Invalid/missing project IDs are rejected, omitted fields on PATCH remain unchanged, and print-only report output stays unchanged structurally. Add a clearly labeled return to context editing on the report's screen-only navigation.

## Verification and delivery

- Strict TDD from project instructions: add focused validation cases and observe RED via `node --test src/features/discovery/web.test.ts`; then unit tests, typecheck/build, and Chromium E2E. Check creating with name only, completing both fields, reload and correct one, example print view reads updated values, invalid IDs and malformed payload, 320 px no overflow, and earlier questions/notes/requirements flow.
- No schema change, dependencies, external data or network publication. Forecast about 300 authored lines; earlier accumulated work exceeds the review budget and the `ask-on-risk` slicing decision remains pending. No commit or push. Keep local changes and document expected results.

## CONTEXT-01 evidence

- RED observed before the context-patch parser was implemented. GREEN: 22 unit cases, typecheck, build, and Chromium E2E passed.
- Verified starting with just a name, saving updated context, reload and partial update, and latest values in the printable report. Existing project evidence and format remain intact; no schema migration or new dependencies.
- Applied locally; commit and publication are still pending the earlier delivery-slicing decision.
