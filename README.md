# Requisia V1

Requisia helps students turn an unclear project problem into a small, evidence-linked set of requirements, track what remains unresolved, and export a readable specification. It is an educational outline inspired by ISO/IEC/IEEE 29148:2018, not a claim of compliance. See the [V1 specification](docs/specs/v1.md) and [current project status](docs/status.md).

## Scope and data

V1 is a local, unauthenticated workspace for one person at a time. It is not a public service, and it has no accounts, real-time collaboration, offline mode, native mobile app, automatic requirement generation, or external-data integrations. Do not expose it to a network or store sensitive information. Source references are saved as links; Requisia does not fetch them.

The app runs on the host. Docker Compose starts **only PostgreSQL 18**, bound to loopback, and stores its data in a named volume. Normal `stop` and `down` preserve that volume. `docker compose down -v` removes it and permanently deletes the local database.

## Run locally

Prerequisites: Docker with the Compose plugin, Node.js 22, and npm.

1. Create `.env` only if it does not already exist, then edit it. Do not overwrite an existing `.env`:

   ```sh
   test -e .env || cp .env.example .env
   ```

2. Replace `replace-with-a-local-password` in both `POSTGRES_PASSWORD` and `DATABASE_URL` with the same private local password (URL-encode it in `DATABASE_URL` if it has URL-reserved characters). If you change `POSTGRES_PORT`, update the port in `DATABASE_URL` too. Keep `.env` private; never commit or share it.
3. Start and wait for PostgreSQL:

   ```sh
   docker compose up -d --wait db
   ```

4. Install dependencies, apply the database migrations, and start the host app:

   ```sh
   npm ci
   npm run db:migrate
   npm run dev
   ```

5. Open <http://127.0.0.1:3000>.

To stop the database without deleting saved data, run `docker compose stop` or `docker compose down`. Keep the named volume unless you intentionally want to erase the database.

## First project workflow

1. Select **Nuevo proyecto** and save a project with its name; context can be left blank initially.
2. From the saved project, open **Editar contexto** to add or update the problem and affected people. Save without inventing answers; context can remain incomplete.
3. Add notes, source references, and unanswered questions. Keep uncertain questions open until there is evidence to answer them. Use **Resolver pregunta** to record the answer; existing note and requirement links still lead to that question.
4. Draft requirements with their source and acceptance criterion. Incomplete drafts can be saved and are identified as incomplete; requirement IDs remain stable when wording changes.
5. Assign each first-delivery priority yourself—Must, Should, Could, or Won't (this time)—and record the reason. Requisia does not assign priorities or treat them as approval.
6. If you change a requirement's meaning, explicitly declare that change and confirm it. Review its linked acceptance criterion and explicitly mark the current criterion reviewed; ordinary wording edits do not silently change review state.
7. From the requirements page, choose **Exportar PDF**, then **Imprimir o guardar PDF**. In the browser print dialog, choose **Guardar como PDF**. The report uses saved data and includes IDs, trace links, criteria, priorities and reasons, plus open, incomplete, and pending items.

## Validation

Run the checks from the project directory:

```sh
npm test
npm run typecheck
npm run build
```

The browser/database integration test requires Chromium (default: `/usr/bin/chromium`, or set `CHROMIUM_PATH`), a running app, and a **separate disposable PostgreSQL database**. It creates synthetic projects and records, exercises persistence and PDF-report rendering, and must not be pointed at a database containing user data.

For example, in a dedicated terminal, start an isolated database on a separate port and with a separate Compose volume:

```sh
POSTGRES_DB=requisia_e2e POSTGRES_USER=requisia_e2e POSTGRES_PASSWORD=e2e-local-only POSTGRES_PORT=55432 \
  docker compose -p requisia-e2e up -d --wait db
```

In another terminal, use that database for migrations and the app, then run the browser flow:

```sh
export POSTGRES_DB=requisia_e2e POSTGRES_USER=requisia_e2e POSTGRES_PASSWORD=e2e-local-only POSTGRES_PORT=55432
export DATABASE_URL='postgres://requisia_e2e:e2e-local-only@127.0.0.1:55432/requisia_e2e'
npm run db:migrate
npm run dev -- --port 3001
```

With the app running, run the integration test in a third terminal:

```sh
BASE_URL=http://127.0.0.1:3001 npm run test:e2e
```

Afterwards, stop the disposable app and this dedicated Compose project using the same environment settings. The integration test uses generated synthetic data; never aim it at a real project database.
