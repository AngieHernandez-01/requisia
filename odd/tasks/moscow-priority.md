# Record MoSCoW priorities

## Objective

Implement FR-04 for the first delivery. Students choose a category and explain the trade-off; no category is inferred or preselected for an unprioritized requirement. Priority does not approve or complete a draft.

## Work unit

- [ ] **PRIO-01 — Save an explicit priority and rationale.** Delegated direct: allow Must, Should, Could, or Won't (this time), and require a nonblank rationale before saving. Show existing categories and reasons when reopening the requirement workspace; a newly created or existing draft with no decision shows **Sin priorizar**. A student can change the decision independently of the draft wording. Project-isolate writes, keep one decision per requirement, and preserve earlier contracts and evidence. No automatic recommendations, new dependencies, external data, or public deployment.

## Verification and delivery

- Strict TDD per project instructions: run `node --test src/features/discovery/web.test.ts` and observe RED for priority parsing before implementation. Then run focused and full unit tests, typecheck, build, and Chromium E2E.
- Browser: no default on a new draft, explicit category/rationale, change saved decision, return in a fresh context, keep another draft unprioritized. Verify invalid categories, empty reasons and project isolation, including at 320 px.
- PostgreSQL: fresh install and additive upgrade from REQ-01 with existing drafts and evidence intact and no automatic category. Verify constraints reject invalid categories and partially supplied decisions.
- Forecast: about 380 authored lines; generated artifacts excluded. Prior accumulated work already exceeds the review budget and the `ask-on-risk` slicing choice remains unresolved. Keep local; no commit or push. Rollback by reverting this migration and feature-specific changes while preserving earlier work.

## PRIO-01 evidence

- RED: focused tests failed before the priority parser existed. GREEN: 14 unit cases, typecheck, production build, and Chromium E2E passed.
- Verified the unprioritized default view, manual category and reason, revision and reopening, persistence across wording edits, missing or invalid decisions rejected, and scoped updates. Direct SQL rejected incomplete and invalid pairs. Upgrade preserved existing requirements and evidence without assigning priorities.
- Applied locally; checkbox stays open pending the same commit-slicing decision. Next product slice: FR-05 trace links.
