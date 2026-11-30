# Proposed architecture

This is a candidate implementation direction for review, not an approved or installed stack. It deliberately keeps product rules independent from framework, persistence, and document rendering so the same requirements and traceability rules govern both the interface and PDF output.

## Proposed components

| Concern | Candidate | Responsibility |
|---|---|---|
| Web application | Next.js + TypeScript | Responsive desktop-first UI and application entry points; phone browser supports reading and notes. |
| Domain | Framework-independent TypeScript modules | Project context, notes, sources, questions, stable requirement IDs, completeness, priority rationale, and explicit review state. |
| Persistence | PostgreSQL + Drizzle | Store project information and relationships so trace links and exports use consistent saved data. |
| PDF export | A dedicated application adapter | Render an export from the same persisted data and domain representation used by the app. |
| Local environment | Docker Compose | Proposed reproducible local services for development; no configuration exists yet. |

No exact dependency versions or setup commands are specified because this stack has not been installed or validated.

## Dependency direction

```text
UI / application entry points
              ↓
      application use cases
              ↓
     domain rules and types
              ↑
   persistence and PDF adapters
```

The domain should not depend on Next.js, database query code, or a PDF library. Application use cases coordinate domain rules with persistence and export adapters. This keeps validation, completeness warnings, stable IDs, and “Needs review” behavior consistent if the UI or export implementation changes.

## Key design constraints

- Model unanswered questions and incomplete drafts as valid saved states, not persistence errors.
- Treat stable IDs as identity; editing requirement wording must not create a new requirement implicitly.
- Require an explicit user declaration when a requirement change affects meaning; V1 does not attempt semantic detection.
- Mark linked criteria pending review after a declared meaning change and require an explicit review action to clear that state.
- Generate PDF content from persisted project data and include enough IDs and links to trace claims back to sources.
- Keep collaboration, native mobile, offline behavior, and external private-data integrations outside the initial architecture.

## Planned validation

Before implementation, define automated behavior tests for incomplete drafts, stable IDs, priority rationale, declared meaning changes, and pending criterion review. Add PDF checks that verify required content and trace references are present. These tests are planned; none have been run.
