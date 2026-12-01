# Draft traceable requirements

## Objective

Implement FR-03 so a student can turn discovery evidence into a requirement draft, leave unknown details blank, and recognize what is still missing. Priority, question-to-requirement links, meaning-change review and export are later slices. No external data fetching, dependencies, or publication.

## Work unit

- [ ] **REQ-01 — Create and edit requirement drafts.** Delegated direct: parser, additive persistence, project-scoped create/update, Spanish responsive workspace, and tests. Assign a database-generated stable identifier and display it as `REQ-001`, etc. A statement is required; an existing project source and acceptance criterion are optional. Identify missing fields explicitly; having both does not imply approval. Editing must preserve the identifier. Reject links from another project and updates outside the requested project. Preserve previous routes, questions, sources and notes.

## Verification and delivery

- Strict TDD per project instructions: extend and run `node --test src/features/discovery/web.test.ts`, observe RED before implementing parser, then GREEN and refactor. Run full unit tests, typecheck, build, and browser E2E.
- Integration: save an incomplete draft, add the source and criterion, edit and reopen in a fresh browser context. Verify ID stability, visible missing-field flags and same-project constraints. Also verify 320 px layout and earlier discovery flow.
- PostgreSQL: fresh migration and upgrade from EVID-02 with notes, questions, and sources preserved; direct writes must reject cross-project requirements source references.
- Forecast: about 440 authored changed lines; generated snapshots excluded. Delivery strategy `ask-on-risk`. Prior work already exceeds the accumulated review budget; slicing remains undecided. Do not commit, push, or publish. Rollback boundary is the new migration and feature-specific changes, without discarding previous work.

## REQ-01 evidence

- RED: focused tests failed before the requirement parser existed. GREEN: 13 unit cases, typecheck, production build, and Chromium E2E passed.
- Verified missing-source and missing-criterion flags, project source and criterion capture, same ID after wording change and reload, and rejection of cross-project links and edits. Direct PostgreSQL writes to a foreign project source were rejected; an upgrade preserved a note, its linked source, and the open question.
- Applied locally; checkbox stays open pending the same commit-slicing decision. Next product slice: FR-04 MoSCoW priority with rationale.
