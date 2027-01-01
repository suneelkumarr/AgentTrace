# AgentTrace Developer Guide

This guide is the shortest path from cloning AgentTrace to understanding where a change belongs. For the product overview, start with the [README](../README.md). For the full system design, see the [Architecture Overview](architecture/overview.md).

## What AgentTrace does

AgentTrace is a local-first forensic debugger for AI coding agents. It imports or receives agent events, validates and redacts them, stores them in SQLite, correlates them into projects, sessions, traces, and spans, and exposes them through a local HTTP API and React dashboard.

The main design rule is simple: **private agent activity stays local by default**. The core binds to `127.0.0.1` unless `--host 0.0.0.0` is explicitly supplied with `AGENTTRACE_API_TOKEN`, validates `Host`/`Origin` on every request, and redacts likely secrets before persistence.

## Try the seeded demo

The fastest way to see real dashboard data is the synthetic demo dataset in [`examples/demo/`](../examples/demo/).

```bash
cd crates/agenttrace-core
blood pkg fetch
blood build agenttrace_core.main --release -o /tmp/agenttrace-core
cd ../..
bash scripts/seed-demo.sh /tmp/agenttrace-core demo.db
/tmp/agenttrace-core serve --db demo.db --port 8080
```

In another terminal:

```bash
cd apps/dashboard
npm install
npm run dev
```

Open <http://127.0.0.1:5173>. The demo contains multiple projects and sessions, repeated commands, errors, file changes, token counts, durations, and a fake secret that should appear only as `[REDACTED]`.

Docker is also available. Compose requires an API token because the core binds `0.0.0.0` inside its container; nginx injects the token when proxying dashboard requests:

```bash
export AGENTTRACE_API_TOKEN="$(openssl rand -hex 32)"
docker compose -f docker/docker-compose.yml up --build
```

## How one event moves through the system

```text
Claude Code / Codex / OpenCode transcript
or canonical JSONL / HTTP event
                |
                v
        ingestion importer
                |
                v
     canonical v1 AgentEvent
                |
                v
 validation + secret redaction
                |
                v
 SQLite projects/sessions/traces/spans/events
                |
                v
       query + analytics layer
                |
                v
       local HTTP API (/v1/*)
                |
                v
 React dashboard (search, pagination, trace detail)
```

Important consequences of that flow:

- Provider-specific formats stop at the importer boundary.
- Everything after ingestion works with the canonical event model.
- Redaction happens before SQLite persistence, not only when the dashboard displays data.
- The dashboard does not read SQLite directly; it uses the HTTP API.
- Provider IDs are scoped as `<provider>:<project>:<provider-session>` so identical provider-local IDs do not collide.

## Repository map

| Area | Path | Responsibility |
|---|---|---|
| Core entry point | [`crates/agenttrace-core/src/main.blood`](../crates/agenttrace-core/src/main.blood) | CLI commands, server startup, host/port validation |
| Provider importers | [`crates/agenttrace-core/src/ingestion/`](../crates/agenttrace-core/src/ingestion/) | Claude Code, Codex, OpenCode, and canonical JSONL ingestion |
| Declarative plugins | [`crates/agenttrace-core/src/plugins/`](../crates/agenttrace-core/src/plugins/) | Versioned importer manifests, built-in registry descriptors, field mapping, and plugin ID scoping |
| Event parser | [`crates/agenttrace-core/src/parser/event.blood`](../crates/agenttrace-core/src/parser/event.blood) | Canonical `AgentEvent` shape |
| Validation/redaction | [`crates/agenttrace-core/src/normalization/normalize.blood`](../crates/agenttrace-core/src/normalization/normalize.blood) | Canonical event types and pre-persistence secret redaction |
| Correlation | [`crates/agenttrace-core/src/correlation/`](../crates/agenttrace-core/src/correlation/) | Trace/session/span relationships, orphan and cycle handling |
| Storage | [`crates/agenttrace-core/src/storage/sqlite.blood`](../crates/agenttrace-core/src/storage/sqlite.blood) | SQLite migrations, persistence, session deletion |
| Queries | [`crates/agenttrace-core/src/query/queries.blood`](../crates/agenttrace-core/src/query/queries.blood) | Project/session/trace search, pagination, trace detail |
| Analytics | [`crates/agenttrace-core/src/analytics/`](../crates/agenttrace-core/src/analytics/) | Overview metrics, intelligence, cost estimation |
| HTTP API | [`crates/agenttrace-core/src/api/server.blood`](../crates/agenttrace-core/src/api/server.blood) | `/v1/*` routes and request/response handling |
| Dashboard | [`apps/dashboard/src/`](../apps/dashboard/src/) | React pages, components, API client, shared types |
| Event contract | [`packages/event-schema/`](../packages/event-schema/) | Canonical v1 event schema and ID rules |
| SDKs | [`sdks/`](../sdks/) | Python and Node.js clients |
| Integrations | [`integrations/`](../integrations/) | Provider samples and OpenTelemetry mapper |
| Benchmarks | [`benchmarks/`](../benchmarks/) | Ingestion, parsing, and memory benchmark scripts |
| Verification | [`scripts/`](../scripts/) | API contract, HTTP boundary, demo seed, full verification |

## Where to make common changes

### Add or fix a provider importer

Start in `crates/agenttrace-core/src/ingestion/`. Keep provider-specific parsing there and emit canonical events. Add a sanitized multi-turn fixture test; do not commit real transcripts, prompts, source code, or secrets.

Also update:

- [`docs/integrations/README.md`](integrations/README.md)
- the HTTP import route only if the provider name or request contract changes
- [`scripts/test-http-boundary.sh`](../scripts/test-http-boundary.sh) if a new ingestion route is added

### Add a declarative importer plugin

For a simple JSONL format, start from [`examples/plugins/generic-agent.plugin.json`](../examples/plugins/generic-agent.plugin.json) instead of adding core code. A manifest maps scalar fields with bounded dotted paths into the canonical event model and may add operational attributes or constants. It must not map prompts, reasoning, assistant text, tool outputs, credentials, cookies, authorization data, environment data, or other sensitive fields; validation rejects those mappings and the reserved `source`/`source_format` attributes.

Validate and test the manifest locally:

```bash
agenttrace-core plugins validate path/to/plugin.json
agenttrace-core import path/to/events.jsonl --plugin path/to/plugin.json --dry-run
```

Plugin IDs are scoped by plugin and project, and transformed events still pass through canonical validation and redaction. Complex stateful formats belong in a built-in importer; executable plugins require a new ADR covering sandboxing, permissions, signing, and resource limits. See [ADR-003](architecture/decisions/ADR-003-declarative-plugin-architecture.md).

### Change redaction

Start in `crates/agenttrace-core/src/normalization/normalize.blood`. Add both secret cases and safe-value cases. A redaction change that removes ordinary diagnostic data is a product regression, even if it is safer.

Cover at least:

- sensitive keys
- nested/stringified JSON payloads
- prompts and tool payloads
- authorization and cookie headers
- command-line arguments
- URL credentials
- safe values such as `token_count` and `--token-count`

### Change storage or migrations

Start in `crates/agenttrace-core/src/storage/sqlite.blood`. Migrations must preserve existing projects, sessions, traces, spans, and events. Add or update tests for upgrading an older database, idempotent migration, backup/restore behavior, and session deletion.

### Change the HTTP API

Start in `crates/agenttrace-core/src/api/server.blood`, then update all contract surfaces together:

- [`docs/api/rest-api.md`](api/rest-api.md)
- [`apps/dashboard/src/services/api.ts`](../apps/dashboard/src/services/api.ts)
- [`apps/dashboard/src/types/trace.ts`](../apps/dashboard/src/types/trace.ts)
- [`scripts/check-api-contract.mjs`](../scripts/check-api-contract.mjs)

Run the API contract check and HTTP boundary suite after API changes.

### Change the dashboard

Pages live in `apps/dashboard/src/pages/`, reusable UI in `apps/dashboard/src/components/`, API calls in `apps/dashboard/src/services/api.ts`, and shared response types in `apps/dashboard/src/types/trace.ts`.

Prefer server-side search and pagination for project, session, and trace lists. Do not reintroduce large client-side preloads.

### Change analytics or intelligence

Start in `crates/agenttrace-core/src/analytics/` and `crates/agenttrace-core/src/anomaly/`. Document whether a metric is measured, estimated, or heuristic. Cost values must keep their pricing date/source visible.

## Local development

### Blood core

Blood is pinned to version `0.0.25`. On a fresh checkout or CI runner, fetch locked dependencies before checking or building:

```bash
cd crates/agenttrace-core
blood pkg fetch
blood check
blood lint
blood test
blood build agenttrace_core.main --release -o /tmp/agenttrace-core
```

Skipping `blood pkg fetch` on a fresh machine causes errors such as:

```text
package.lock: official dependency bsqlite is not cached
```

### Dashboard

```bash
cd apps/dashboard
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

The Vite development server binds to `127.0.0.1:5173` and proxies `/v1` to `http://127.0.0.1:8080` by default.

### Full verification

On Windows with WSL2:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts\verify-all.ps1
```

That runs Blood tests, dashboard typecheck/tests, Python and Node SDK tests, the API contract check, and HTTP ingestion boundary tests.

Useful individual checks:

```bash
node scripts/check-api-contract.mjs
bash scripts/test-http-boundary.sh
```

## Testing expectations

- Add a regression test for every bug fix.
- Importer tests must use sanitized fixtures.
- Redaction tests must include safe values that should not be redacted.
- HTTP ingestion changes must cover valid, duplicate, malformed, validation, invalid UTF-8, oversized, and redaction cases where applicable.
- Migration changes must test an older database fixture, not only a fresh database.
- Dashboard API changes must keep TypeScript types, API documentation, and the contract checker in sync.
- Benchmark claims must include the date, environment, commit, workload, and whether the working tree was clean. Do not claim competitor superiority without a same-workload, same-hardware comparison.

## Security rules for contributors

- Never commit real transcripts, prompts, API keys, tokens, cookies, private source code, or local databases.
- Keep localhost as the default bind address.
- Treat `--host 0.0.0.0` as an explicit deployment choice, not a convenience default. It requires `AGENTTRACE_API_TOKEN`; never pass the token as a command-line argument or commit it.
- Redact before persistence.
- Use parameterized SQL.
- Keep ingestion bounded and reject oversized bodies.
- When reporting a vulnerability, follow [`SECURITY.md`](../SECURITY.md).

## Reading path for a new developer

1. [`README.md`](../README.md)
2. [`examples/demo/README.md`](../examples/demo/README.md)
3. [`docs/architecture/overview.md`](architecture/overview.md)
4. [`packages/event-schema/README.md`](../packages/event-schema/README.md)
5. [`docs/api/rest-api.md`](api/rest-api.md)
6. [`crates/agenttrace-core/src/main.blood`](../crates/agenttrace-core/src/main.blood)
7. [`crates/agenttrace-core/src/ingestion/`](../crates/agenttrace-core/src/ingestion/)
8. [`crates/agenttrace-core/src/normalization/normalize.blood`](../crates/agenttrace-core/src/normalization/normalize.blood)
9. [`crates/agenttrace-core/src/storage/sqlite.blood`](../crates/agenttrace-core/src/storage/sqlite.blood)
10. [`crates/agenttrace-core/src/query/queries.blood`](../crates/agenttrace-core/src/query/queries.blood)
11. [`crates/agenttrace-core/src/api/server.blood`](../crates/agenttrace-core/src/api/server.blood)
12. [`apps/dashboard/src/App.tsx`](../apps/dashboard/src/App.tsx)
13. [`apps/dashboard/src/services/api.ts`](../apps/dashboard/src/services/api.ts)
