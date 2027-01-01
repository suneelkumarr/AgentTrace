# Changelog

All notable changes to AgentTrace will be documented in this file.

## [Unreleased]

### Added
- Real Claude Code session-transcript import with metadata skipping, split-message token-usage deduplication, tool call/result correlation, explicit unknown outcomes for unfinished tools, and privacy-preserving exclusion of prompts, thinking, assistant text, and tool outputs.
- Real Codex rollout import with session/turn tracking, tool call/output correlation, shell exit-code and wall-time parsing, `apply_patch` file-action extraction, token-usage events, and privacy-preserving exclusion of prompts, reasoning, messages, patch contents, and tool outputs.
- Real OpenCode session-export import, including sanitized exports, with LLM token usage, tool status/duration/exit-code extraction, per-file patch events, and privacy-preserving exclusion of prompts, reasoning, assistant text, snapshots, and tool outputs.
- Aggregate-only real-provider validation harness (`scripts/validate-real-providers.py`) that imports real local Claude Code, Codex, and OpenCode sessions into temporary databases and checks coverage, privacy exclusions, and re-import idempotency without printing transcript content.
- Real OpenTelemetry validation harness (`scripts/validate-otlp.py`) that captures an OTLP/HTTP protobuf export from the OpenTelemetry SDK, converts it through the OTLP mapper, and verifies error-span and token handling; the mapper now accepts protobuf JSON status enum names such as `STATUS_CODE_ERROR` as well as numeric status codes, and prompt/completion/message-content and credential attributes are redacted during conversion.
- Database upgrade validation harness (`scripts/validate-upgrade.py`), overridable Docker host ports (`AGENTTRACE_CORE_PORT`, `AGENTTRACE_DASHBOARD_PORT`) for isolated smoke tests without port conflicts, and a `.dockerignore` that keeps local dependencies, build output, databases, and demo media out of Docker build contexts.
- Execution replay in trace detail with chronological play/pause, scrubbing, restart, speed control, jump-to-error, cumulative error/command/file/token/duration metrics, step navigation, and synchronized span waterfall and inspector state.
- Exportable markdown debugging reports via `agenttrace-core report <trace_id>` and `GET /v1/export/{id}/report`, with bounded event/span tables, explicit unavailable values, escaped cells, and an attribute exposure classification that excludes prompts, reasoning, assistant text, and tool outputs.
- Standalone HTML debugging reports via `agenttrace-core report <trace_id> --format html`, `GET /v1/export/{id}/report?format=html`, and MCP `get_trace_report` with `format: "html"`, sharing markdown's privacy exclusions, bounds, summary, and evidence boundary; stored values are HTML-escaped and the document contains no scripts or external assets.
- Local stdio MCP server via `agenttrace-core mcp [--db PATH]` exposing seven read-only trace-query tools (`get_trace`, `list_traces`, `list_sessions`, `list_events`, `analyze_session`, `get_trace_report`, `get_overview`) over stored, redacted data, with protocol-version negotiation, verbatim string/number request IDs, bounded requests/results/pagination, and no network listener.
- Declarative importer plugins via `agenttrace-core plugins list`, `agenttrace-core plugins validate <manifest_path>`, and `agenttrace-core import <jsonl_path> --plugin <manifest_path>`, with versioned JSON manifests, bounded field mappings, sensitive-field rejection, plugin-scoped IDs, and canonical validation/redaction before persistence; plugins contain no executable code and are not accepted over HTTP or MCP.

### Security
- HTTP authentication boundary (ADR-004): every request must carry an allowlisted `Host` (loopback plus exact `AGENTTRACE_ALLOWED_HOSTS` entries), cross-origin/`null` `Origin` and `Sec-Fetch-Site: cross-site` requests are rejected, and `--host 0.0.0.0` now refuses to start without `AGENTTRACE_API_TOKEN` and requires `Authorization: Bearer <token>` on every route. Docker Compose requires the token and the nginx/Vite dashboard proxies inject it server-side; Python and Node SDKs accept a token or read the same environment variable. Existing unauthenticated `0.0.0.0` deployments must set a token — an intentional breaking security change.

## [0.2.0] — 2026-12-28

### Added
- Seeded synthetic demo dataset, idempotent demo seed script, real dashboard screenshot, and developer guide.
- Reproducible 100,000- and 1,000,000-event scale benchmark covering chunked CLI import, HTTP ingestion, query latency, database size, memory, cold start, and dashboard-style API load.
- Recorded clean-clone scale results from commit `8967fe0`: 8,737 events/sec at 100,000 events, 7,665 events/sec at 1,000,000 events, and 4,147 events/sec for sequential HTTP JSONL ingestion under the documented synthetic workload.
- Redesigned the dashboard with a restrained production design system, grouped navigation with live counts, richer overview and investigation views, accessible focus and reduced-motion support, responsive mobile layout, and safer session-deletion confirmation.
- Hardened dashboard accessibility with a skip link, correct heading order, live result and refresh feedback, labelled visualizations and tables, larger targets, and keyboard navigation for the span waterfall; lazy-loaded non-overview views and documented the design system.
- Added a live merged log and trace stream backed by `GET /v1/events`, with two-second polling, pause/resume, project/category/search filters, new-event highlighting, trace drill-down, and background refresh for overview, project, session, trace, and trace-detail views.
- Added a complete live integration demo with multi-service Python and Node producers, integration snippets for SDK, HTTP, and JSONL ingestion, and guidance for IDs, attributes, redaction, and fail-open emission.
- Improved the Live stream's stale-core error message so a missing `GET /v1/events` route explains that `agenttrace-core` needs to be rebuilt and restarted.
- Settled the shared canonical event contract: typed nested `agent`, `llm`, `tool`, and `operation` metadata takes precedence over documented legacy attribute fallbacks, with per-field provenance recorded at ingestion.
- Hardened analytics correctness: distinct failed operations are not double-counted, unknown command outcomes are explicit, unavailable latency/cost values are `null` instead of zero, and malformed or missing data is reported with confidence and coverage.
- Added metric provenance and source-event references, latency percentiles and bottleneck share, repeated-command retry heuristics, and dashboard confidence/status indicators.
- Added pricing-table validation, effective-date selection by `as_of_date`, ambiguous-price detection, and explicit unavailable-cost reasons.
- Aligned Claude Code, Codex, OpenCode, OpenTelemetry, Python SDK, and Node SDK producers/importers with the canonical operation-status contract, including failed commands remaining `command.executed` with `operation_status = "error"`.

## [0.1.0] — 2026-12-28

### Added
- **Blood Core Engine (`crates/agenttrace-core`):**
  - Canonical v1 event parser, validator, and pre-persistence secret redactor (`normalization/`).
  - Bounded JSONL ingestion (`POST /v1/events/jsonl`) and isolated importers for Claude Code, Codex, and OpenCode (`POST /v1/import/{provider}`).
  - Project-scoped provider session, trace, event, and span IDs to prevent cross-provider and cross-project collisions.
  - Trace correlation, `event_id` deduplication, orphan-parent detection, and span cycle detection (`correlation/`).
  - Versioned SQLite migrations through v3, parameterized queries, session-completion monotonicity, backup/restore coverage, and explicit session deletion (`storage/`, `query/`).
  - Intelligence engine: repeated command detection, failure categorization, latency summaries, configurable dated model pricing, and session comparison (`anomaly/`, `analytics/`).
  - Thin local HTTP API with 16 `/v1/*` routes and CLI (`init`, `serve`, `import --dry-run`, `inspect`, `export`, `sessions`, `overview`, `analyze`, `compare`, `prune`, `doctor`, `version`).
- **Web Dashboard (`apps/dashboard`):**
  - React + TypeScript + Mantine UI with Overview, Projects, Sessions, Traces, Errors, Trace Detail, Intelligence, and Settings views.
  - Server-side search and pagination for projects, sessions, and traces.
- **SDKs & Integrations:**
  - Python and Node.js SDKs, CLI wrapper, and OpenTelemetry mapper.
- **Tooling & Docs:**
  - Dockerfiles + `docker-compose.yml`, GitHub Actions CI, API contract checks, HTTP ingestion boundary tests, architecture/operations documentation, and recorded 10,000-event benchmarks.

### Security
- Expanded pre-persistence redaction for nested payloads, prompts, tool data, authorization/cookie headers, command arguments, URL credentials, JWTs, and common secret formats.
- Localhost binding by default; binding every interface requires explicit `--host 0.0.0.0`.
- HTTP boundary coverage for every ingestion route, including malformed input, validation failures, invalid UTF-8, oversized bodies, duplicate idempotency, and redaction.

### Known Limitations
- Provider trace detail is session-level because provider transcripts do not consistently provide separate trace IDs or reliable operation start/end pairs.
- Databases containing older provider IDs without the project segment are not migrated automatically; affected sessions should be deleted and re-imported or imported into a fresh database.
- Published benchmarks are single synthetic-workload runs on the documented WSL2 environment, not competitor comparisons.
