# Requisia

Requisia helps students turn an unclear project problem into a small, evidence-linked, prioritized set of requirements, track what remains unresolved, and export a readable specification. It is an educational outline inspired by **ISO/IEC/IEEE 29148:2018** and **MoSCoW (DSDM)**, not a claim of formal compliance. See the [V1 specification](docs/specs/v1.md), [architecture](docs/architecture.md), and [project status](docs/status.md).

## Key capabilities

- **Discovery workspace:** capture project context (problem, affected people, optional **assumptions** and **constraints**), HTTP(S) source references, linked notes, and open/resolved questions (with safe edit, delete, and question reopening).
- **One-click example project:** load a realistic lab-equipment booking project from the empty home state to explore the entire workflow immediately.
- **Traceable requirements (`REQ-001` per project):**
  - Classify requirements as **Functional (FR)** or **Non-functional (NFR)**.
  - Draft incomplete requirements safely — missing source or acceptance criterion is explicitly flagged, never disguised as approved.
  - Built-in **Dado / Cuando / Entonces (BDD)** and **error-case** criterion templates, plus **non-blocking ISO 29148 quality hints** for ambiguous terms, compound statements, and implementation details.
  - Explicit **criterion review** workflow whenever a student declares a meaning change.
- **MoSCoW prioritization & balance:** assign `Must`, `Should`, `Could`, or `Won't` with a mandatory rationale, plus a live distribution bar that alerts when `Must` exceeds the DSDM **60% rule**.
- **Cards & Traceability Matrix (RTM):** switch between Cards and a filterable **RTM table** with text search and status/priority/kind filters.
- **Multi-format exports & pre-delivery checklist:**
  - Dedicated **A4 printable PDF** report generated from a `REPEATABLE READ` PostgreSQL snapshot, including a screen-only **pre-delivery review checklist** and an explicit **Out of scope (`Won't`)** section.
  - One-click **Markdown (`.md`)** specification and **CSV RTM (`.csv`, UTF-8 BOM)** downloads.
- **Modern responsive UX:** light mode by default with a persistent dark mode toggle, slide-over edit drawers, toast feedback, 320px+ responsive reflow, and an installable **PWA Web App Manifest**.

## Scope and data

Requisia currently runs as a **local, unauthenticated workspace** for one person at a time. It has no accounts, real-time collaboration, automatic AI requirement generation, or external-data integrations. Do not expose it to a public network or store sensitive information. Source references are saved as links; Requisia does not fetch them.

The app runs on the host. Docker Compose starts **only PostgreSQL 18**, bound to `127.0.0.1`, and stores its data in a named volume. Normal `stop` and `down` preserve that volume; `docker compose down -v` permanently deletes the local database.

## Run locally

Prerequisites: Docker with the Compose plugin, Node.js 22, and npm.

1. Create `.env` only if it does not already exist, then edit it:

   ```sh
   test -e .env || cp .env.example .env
   ```

2. Replace `replace-with-a-local-password` in both `POSTGRES_PASSWORD` and `DATABASE_URL` with the same private local password (URL-encode it in `DATABASE_URL` if it has URL-reserved characters). Keep `.env` private; never commit or share it.
3. Start and wait for PostgreSQL:

   ```sh
   docker compose up -d --wait db
   ```

4. Install dependencies, apply database migrations, and start the app:

   ```sh
   npm ci
   npm run db:migrate
   npm run dev
   ```

5. Open <http://127.0.0.1:3000>.

To stop PostgreSQL without deleting saved data, run `docker compose stop` or `docker compose down`.

## Validation

Run the full local checks from the project directory:

```sh
npm run lint
npm test
npm run typecheck
npm run build
```

### Browser & database E2E test

The Playwright E2E suite (`scripts/e2e.mjs`) requires Chromium (default `/usr/bin/chromium`, or set `CHROMIUM_PATH`), a running app, and a **separate disposable PostgreSQL database** — never point it at user data.

1. Start an isolated disposable database:

   ```sh
   POSTGRES_DB=requisia_e2e POSTGRES_USER=requisia_e2e POSTGRES_PASSWORD=e2e-local-only POSTGRES_PORT=55432 \
     docker compose -p requisia-e2e up -d --wait db
   ```

2. Migrate and run the app against the disposable database:

   ```sh
   export POSTGRES_DB=requisia_e2e POSTGRES_USER=requisia_e2e POSTGRES_PASSWORD=e2e-local-only POSTGRES_PORT=55432
   export DATABASE_URL='postgres://requisia_e2e:e2e-local-only@127.0.0.1:55432/requisia_e2e'
   npm run db:migrate
   npm run dev -- --port 3001
   ```

3. Run the E2E suite:

   ```sh
   BASE_URL=http://127.0.0.1:3001 npm run test:e2e
   ```

4. Tear down the disposable database afterwards:

   ```sh
   POSTGRES_DB=requisia_e2e POSTGRES_USER=requisia_e2e POSTGRES_PASSWORD=e2e-local-only POSTGRES_PORT=55432 \
     docker compose -p requisia-e2e down -v
   ```
