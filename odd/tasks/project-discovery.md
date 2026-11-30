# Project discovery — first domain work unit

## Objective and scope

Students can start documenting a project while the problem, affected people, or answers are still unknown. Implement the framework-independent domain portion of FR-01 and FR-02. Web UI, durable persistence, notes and source links, PDF, and container setup are not part of this work unit.

## Work unit

- [x] **DISC-01 — Represent incomplete project context and open questions.** Delegated direct implementation: domain and automated tests are separate non-trivial files. Keep project/question identifiers stable, accept missing context and unanswered questions, and reject blank or duplicate question identifiers or blank question text. Adding a question must not mutate the previous project value.

## Verification and delivery

- Strict TDD is enabled by the current project instructions: observe RED before adding any domain implementation, then GREEN, then refactor and re-run. Exact focused runner: `node --test src/features/discovery/domain.test.ts` (Node.js 22+, no external dependencies). This verifies domain behavior, not FR-01/FR-02 persistence or browser acceptance.
- Rollback boundary: the discovery domain, its test, and the accompanying status update. No runtime service or migration is affected.
- Delivery strategy: `ask-on-risk`. Estimated authored change: about 160 lines; no PR or push is in scope. One local Conventional Commit for the behavior, its test, and the status update.
- Work-unit commit: `b6309d2932e660bbcc95115ae344d61088c0988f` (151 additions, 5 deletions, including tests and documentation).
- RED: `node --test src/features/discovery/domain.test.ts` exited 1 with `ERR_MODULE_NOT_FOUND` before the domain source existed. GREEN: the same command exited 0 with all five cases passing in the project checkout on Node.js 22.23.5. `node src/features/discovery/domain.test.ts` independently confirmed 5 passed, 0 failed.
- Native review: off by global setting, unchanged. The standalone risk assessment could not create its temporary Git index under the sandbox. Independent read-only verification found no material issue and reproduced the passing tests on the committed files.
- Browser, persistence, and Docker checks: not applicable to this unit; these are not implemented or verified.
- Next step after this work unit: connect the domain to the first web screen with durable storage once tooling access is confirmed.
