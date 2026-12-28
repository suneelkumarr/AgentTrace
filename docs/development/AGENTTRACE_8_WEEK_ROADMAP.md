# AgentTrace — Complete 8-Week Engineering & SDLC Roadmap

**Product:** AgentTrace — local-first AI agent observability and forensic debugging  
**Goal:** Build a credible, installable, tested, maintainable open-source v0.1.0  
**Environment:** Windows 11 + WSL2 Ubuntu  
**Core language:** Blood  
**Development tools:** Antigravity + Claude Code  
**Initial interfaces:** CLI + local HTTP API  
**Later UI:** React + TypeScript + Mantine  
**Storage direction:** SQLite + optional JSONL archive

> This is an engineering plan, not a guarantee that every feature will fit into eight calendar weeks. Blood is pre-alpha: verify every API, package and compiler feature against the pinned version. If a weekly acceptance gate fails, fix it before moving on. Do not invent unsupported APIs or report unrun tests as passing.

---

## 0. Product definition

### Mission

AgentTrace helps developers understand and debug AI agent sessions:

- What happened during a session?
- Which model, tool, command or operation ran?
- Which files were created, changed or deleted?
- What happened before an error?
- Were operations retried or repeated?
- Where was execution time spent?
- What token usage and estimated cost can be derived from available telemetry?
- Can a developer search, inspect, export and reconstruct a session?

**Initial differentiation:** a local-first forensic debugger for AI coding-agent sessions, rather than a generic hosted observability platform.

### Product principles

1. Local-first: data stays on the developer's machine by default.
2. Privacy-first: redact secrets; do not capture source contents by default.
3. Evidence over guesses: label observed, inferred, estimated and unavailable data distinctly.
4. Reliability: never silently lose acknowledged events.
5. Interoperability: align with OpenTelemetry and applicable OpenInference concepts.
6. Maintainability: clear module boundaries, documented contracts and automated tests.
7. Incremental delivery: every change leaves the repository coherent and buildable.
8. Blood-first core: do not move core logic to another language merely because a Blood API is unfamiliar.
9. Honest performance: publish no benchmark claim without reproducible measurements.
10. Security by design: do not use unaudited Blood cryptography or TLS for security-sensitive production functionality.

### v0.1.0 scope

**Must have**

- Reproducible WSL2 development setup and pinned Blood compiler.
- Verified Blood core feasibility.
- Versioned event schema.
- JSON/JSONL import.
- Event validation and normalization.
- Session, trace and span correlation.
- Duplicate handling and documented ordering semantics.
- SQLite persistence, or a documented and approved storage alternative if feasibility blocks SQLite.
- Local HTTP API.
- CLI for import, list, show and export.
- Dashboard for sessions and trace details.
- Redaction and local-only defaults.
- Risk-based unit, integration, property and end-to-end tests.
- Installation and troubleshooting documentation.

**Should have if feasible**

- Claude Code, Codex and OpenCode importers.
- Tool/command inspection and file-change metadata.
- Retry and repeated-operation heuristics.
- Latency summaries.
- Token usage when source telemetry provides it.
- Cost estimates using configurable, dated pricing data.
- Docker packaging.

**Explicitly defer**

- Hosted multi-tenant SaaS and team accounts.
- Complex role-based access control.
- Autonomous remediation.
- Full source-code capture.
- Production security enforcement or sandboxing.
- Claims of cryptographic tamper-proofing.
- Native desktop packaging if a local web dashboard is sufficient.
- Integrations without verified formats and fixtures.

---

## 1. Mandatory SDLC process for every prompt

Every user prompt is a work item. Follow the applicable SDLC stages every time. Scale depth to risk, but never skip impact analysis, verification, review or an honest report.

### 1.1 Requirements analysis

1. Restate the expected outcome.
2. Identify users, inputs, outputs, constraints and out-of-scope work.
3. Identify ambiguity and contradictions.
4. Ask a focused clarification question if a missing decision materially changes behavior, especially for destructive actions, security, privacy, retention, compatibility or public contracts.
5. Convert the request into testable acceptance criteria.

### 1.2 Repository and impact analysis

1. Read `AGENTS.md` and relevant documentation.
2. Inspect branch, working tree and relevant code before editing.
3. Inspect callers, tests, schemas, migrations, configuration and downstream consumers.
4. Identify API, schema, persistence and compatibility impact.
5. Check the actual pinned Blood compiler and verified APIs.
6. Consider security, privacy, performance, concurrency and operational risks.
7. Never overwrite or discard user changes.

### 1.3 Design and planning

For non-trivial work, document:

- Proposed behavior and data flow.
- Module/interface boundaries.
- Data, schema and API changes.
- Error and failure behavior.
- Concurrency and ordering semantics.
- Security and privacy controls.
- Alternatives and trade-offs.
- Edge-case test strategy.
- Migration and rollback strategy, where relevant.

Record architecture-level decisions as ADRs in `docs/architecture/decisions/`.

### 1.4 Test design

Consider applicable cases before or alongside implementation:

- Happy path and normal input.
- Empty, missing, null, malformed and invalid input.
- Minimum, maximum and oversized boundaries.
- Duplicate requests and idempotency.
- Out-of-order events and timestamp differences.
- Concurrent requests and race conditions.
- Partial failures, interruptions and recovery.
- Timeout, cancellation, retry and backoff.
- Persistence failure, rollback, restart and recovery.
- Permission failures and invalid paths.
- Secret redaction and sensitive-data handling.
- Backward compatibility and schema-version mismatch.
- Unicode, escaping and encoding.
- Performance and memory behavior for hot paths.

Explicitly consider relevant categories and state why an apparently relevant category does not apply.

### 1.5 Implementation

- Implement only the agreed scope.
- Follow existing conventions and keep changes focused.
- Add/update tests with the implementation.
- Validate untrusted input at boundaries.
- Handle errors deliberately; never silently swallow them.
- Preserve compatibility unless a breaking change is approved.
- Do not invent Blood syntax, packages, APIs, standard-library behavior or compiler flags.
- Verify unfamiliar Blood features using the pinned compiler, official docs or a minimal compile experiment.
- Do not add dependencies without checking necessity, maintenance, license and compatibility.
- Never weaken or delete tests just to obtain a green result.

### 1.6 Verification and quality gates

Run applicable checks and report exact commands/results:

1. Formatting.
2. Lint/static analysis.
3. Type checking, where supported.
4. Unit tests.
5. Property tests.
6. Integration tests.
7. API/contract tests.
8. End-to-end tests for user journeys.
9. Build/compile checks.
10. Security and secret checks.
11. Dependency/license checks when dependencies change.
12. Migration and compatibility tests when contracts change.
13. Performance/load tests for hot paths.

Run narrow tests first, then broader regression tests when practical. If a check cannot run, state exactly what was not run and why. Do not claim success without observed output.

### 1.7 Review, documentation and delivery

Review the actual diff for correctness, missing edge cases, races, data loss, compatibility, SQL injection, path traversal, secret leakage, unsafe defaults, resource leaks, debug code and unrelated changes. Fix in-scope issues and rerun affected checks.

Update relevant README, API, schema, configuration, installation, troubleshooting, integration, changelog and ADR documentation as needed.

Do not commit, push, deploy, tag or release unless explicitly asked.

### 1.8 Required task report

**Before work**

- User outcome:
- Assumptions / clarifications:
- Acceptance criteria:
- Relevant files and behavior inspected:
- Impacted modules and contracts:
- Risks:
- Edge-case test matrix:
- Design and plan:

**After work**

- Files changed:
- Implementation summary:
- Tests added/updated:
- Exact commands executed:
- Passed / failed / not-run checks:
- Build/compile result:
- Security/privacy review:
- Compatibility/migration notes:
- Known limitations:
- Next recommended step:

Never fill this report with imagined results. Use “not run”, “blocked” or “not applicable” when appropriate.

---

## 2. Architecture overview

```text
Coding agents / AI applications
  Claude Code | Codex | OpenCode | custom agents
                    |
                    v
           Importers / SDKs / OTLP
                    |
                    v
             Ingestion boundary
                    |
                    v
               Blood core
   +-----------------------------------+
   | parse -> validate -> normalize    |
   | correlate -> deduplicate          |
   | aggregate -> query                |
   | retry/repetition analysis         |
   +-----------------------------------+
                    |
                    v
            Storage abstraction
             SQLite + JSONL
                    |
             +------+------+
             |             |
             v             v
          Local API       CLI
             |
             v
       React dashboard
```

### Component ownership

**Blood core** owns parsing, validation, normalization, session/trace/span correlation, ordering, deduplication, aggregation, query logic and core CLI logic where appropriate. It must not depend on React or browser APIs.

**Adapters** own provider-specific parsing, source-format/version detection, conversion to canonical events, provenance and malformed-record reporting.

**Storage** owns migrations, transactions, durability, indexes, retention, deletion and queries behind a small interface.

**API** owns local HTTP transport, validation, versioned routes, pagination, filtering and consistent errors. Bind to localhost by default.

**Dashboard** owns presentation and interaction only. It consumes documented API contracts and must not duplicate core trace-processing logic.

---

## 3. Canonical event model

### 3.1 Event envelope

Fields, where applicable:

- `schema_version`
- `event_id`
- `project_id`
- `session_id`
- `trace_id`
- `span_id`
- `parent_span_id`
- `event_type`
- `event_time`
- `ingested_at`
- `source`
- `agent`
- `attributes`

Use stable identifiers and UTC timestamps with explicit timezone semantics. Keep event time separate from ingestion time.

### 3.2 Initial event types

```text
session.started
session.completed
session.interrupted
agent.started
agent.completed
llm.request
llm.response
tool.started
tool.completed
tool.failed
command.executed
file.created
file.modified
file.deleted
span.started
span.completed
span.failed
exception.raised
annotation.created
```

Do not assume every provider supplies every event. Missing information remains missing; do not fabricate events.

### 3.3 Span and ordering semantics

A span includes trace ID, span ID, optional parent ID, operation name/type, start/end times or incomplete status, status, attributes and provenance.

Define behavior for missing parent, parent arriving later, child arriving first, duplicate span, end without start, start without end, conflicting timestamps, multiple roots, cycles and invalid parent relationships.

Define stable event identity, duplicate scope, tie-breaking for equal timestamps, late-event behavior and whether source order is preserved separately from event-time order. Prefer OpenTelemetry trace concepts and applicable OpenInference conventions.

---

# Week 1 — Foundation and Blood feasibility

**Objective:** Set up the environment, learn only the Blood features needed and prove that the core can parse, normalize, correlate and persist representative events. Do not build the dashboard.

## Day 1 — WSL2 and development environment

### Tasks

1. Verify Windows version and WSL2 availability.
2. Install/verify Ubuntu.
3. Update Ubuntu packages.
4. Verify Clang 16+ and other Blood prerequisites.
5. Install Git and basic development utilities.
6. Install Blood using the current official instructions.
7. Verify `blood --version`.
8. Create `~/projects/agenttrace` and initialize Git.
9. Add `.gitignore`, `README.md`, `AGENTS.md` and `CLAUDE.md`.
10. Confirm Claude Code and Antigravity can access the same WSL workspace.

Keep source code inside the WSL Linux filesystem (for example, `~/projects/agenttrace`) rather than `/mnt/c` unless there is a specific reason. Record OS, architecture, Clang and Blood versions. Keep credentials and private traces out of Git.

### Deliverables

- `docs/development-environment.md`
- Reproducible setup notes.
- Initial repository structure.

## Day 2 — Blood project and fundamentals

1. Create a minimal project using the current documented Blood workflow.
2. Run the supported check, test and run commands.
3. Study namespaces, structs, enums, functions and visibility.
4. Study ownership and value semantics.
5. Study `Option`/`Result` and error propagation.
6. Study collections and iteration.
7. Study effects and service injection using official examples.
8. Inspect installed language/package documentation.

**Deliverable:** a small compiling Blood learning project with tests. Do not infer Blood syntax from Rust, Go or another language.

## Day 3 — JSON and event model experiment

1. Inspect the actual JSON package/API available.
2. Parse a representative event fixture.
3. Convert parsed data into typed internal structures.
4. Validate required fields.
5. Handle unknown optional fields.
6. Handle malformed JSON, empty input and oversized payloads.
7. Define parser error representation.
8. Add unit tests.

Fixtures: valid event, empty object, missing event ID, missing trace ID, wrong field type, invalid timestamp, unknown event type, unknown optional attribute, invalid encoding where relevant, oversized input, nested attributes, escaped strings and Unicode.

**Deliverable:** JSON parsing and validation feasibility module with automated tests.

## Day 4 — Correlation and concurrency experiment

1. Group events by trace ID.
2. Associate spans with parent spans.
3. Define stable ordering.
4. Test out-of-order arrival.
5. Test duplicate IDs.
6. Simulate multiple producers.
7. Test queue saturation, cancellation and shutdown if the chosen concurrency model uses queues/tasks.
8. Document ordering assumptions.

Invariants: trace ID survives normalization; identical valid input yields deterministic correlation; duplicate behavior is deterministic; temporarily missing parents are not silently discarded; invalid events do not corrupt valid events.

**Deliverable:** tested correlation prototype and concurrency design note.

## Day 5 — SQLite feasibility and baseline

1. Inspect current SQLite/SQL package docs and examples.
2. Verify package compatibility with the pinned compiler.
3. Create a minimal database/table.
4. Insert and retrieve a record.
5. Test transaction and error behavior.
6. Test duplicate-key behavior.
7. Test database unavailable and permission failure where practical.
8. Benchmark a small representative dataset.
9. Write the feasibility report.

### Week 1 test matrix

| Area | Cases |
|---|---|
| JSON | valid, malformed, empty, oversized |
| Schema | missing fields, wrong types, unknown fields |
| Correlation | same trace, different trace, missing parent |
| Ordering | out-of-order, equal timestamp |
| Deduplication | duplicate ID, repeated import |
| Concurrency | parallel producers, cancellation |
| Storage | insert, read, duplicate, rollback, unavailable DB |
| Build | clean build, pinned toolchain |

### Week 1 deliverables

- Reproducible WSL2 setup.
- Blood compiler version pinned.
- Minimal Blood project.
- JSON parsing and validation experiments.
- Trace correlation and concurrency experiments.
- SQLite feasibility report.
- Unit/property tests where supported.
- Initial benchmark baseline.
- `docs/FEASIBILITY.md`.

### Week 1 exit gate

The core compiles reproducibly; a valid event parses and normalizes; events correlate by trace ID; invalid input returns explicit errors; duplicate semantics are documented and tested; a representative trace can be persisted and retrieved, or a blocker and approved storage decision are documented; tests actually run.

---

# Week 2 — Event ingestion engine

**Objective:** Turn Week 1 experiments into a clean, tested Blood domain core with a versioned event contract.

## Day 1 — Event schema specification

1. Write the event schema document.
2. Define required and optional fields.
3. Define event types.
4. Define ID format and validation.
5. Define timestamp format and semantics.
6. Define attribute value types and size limits.
7. Define schema versioning policy.
8. Define unknown-field behavior.
9. Define source provenance fields.
10. Add representative fixtures.

**Deliverables:** `docs/event-schema.md`, fixtures and compatibility policy.

## Day 2 — Parser and validator

1. Implement parser boundary.
2. Separate syntactic JSON parsing from semantic validation.
3. Validate IDs, timestamps and event types.
4. Validate payload size and nesting limits.
5. Produce actionable errors with record location/context.
6. Preserve safe optional attributes.
7. Reject invalid required fields.
8. Avoid logging sensitive raw payloads in errors.

Tests: empty input, invalid JSON, missing required keys, wrong types, invalid timestamp, unknown event type, unknown optional attributes, large strings, deeply nested attributes, Unicode, escaped values and duplicate IDs.

## Day 3 — Normalization

1. Map provider/source event forms to canonical event types.
2. Normalize timestamp representation.
3. Normalize agent and tool metadata.
4. Preserve source event name and version.
5. Preserve provenance.
6. Apply privacy redaction before persistence.
7. Ensure deterministic normalization.
8. Document lossy conversions.

Tests: equivalent source events normalize consistently; missing optional metadata stays absent; unknown fields are not fabricated into canonical fields; redaction does not corrupt unrelated text.

## Day 4 — Trace/session/span correlation

1. Group by project/session/trace.
2. Build span parent-child relationships.
3. Handle parent arriving after child.
4. Handle multiple roots and orphan spans.
5. Detect cycles/invalid parent graphs.
6. Define event-time vs ingestion-time ordering.
7. Define stable tie-breaking.
8. Handle late-arriving events.
9. Ensure repeated imports are idempotent.

Tests: single root, nested spans, independent traces, missing/late parent, duplicate event, equal timestamps, out-of-order timestamps, invalid parent cycle, incomplete span, multiple roots and late event after session completion.

## Day 5 — Core API and hardening

1. Define small public core interfaces.
2. Separate parsing, validation, normalization and correlation.
3. Define structured error categories.
4. Add property tests for invariants where supported.
5. Add generated-input tests where supported.
6. Add regression fixtures for bugs.
7. Profile obvious hot paths.
8. Review memory growth and input limits.
9. Document module contracts.

### Week 2 deliverables

- Versioned canonical event schema.
- Blood parser, validator and normalizer.
- Correlation engine.
- Duplicate handling and error model.
- Fixture library.
- Unit/property tests.
- `docs/core-design.md`.

### Week 2 exit gate

Supported fixtures parse or fail with documented errors; normalization is deterministic; correlation invariants pass; duplicate and out-of-order semantics are tested; sensitive data is not leaked; public core interfaces are documented; no known critical data-corruption bug remains.

---

# Week 3 — Storage and persistence

**Objective:** Make imported events durable and queryable across process restarts.

## Day 1 — Storage design

1. Define storage abstraction.
2. Design SQLite schema.
3. Define primary keys and unique constraints.
4. Define foreign-key relationships.
5. Define transaction boundaries.
6. Define retention and deletion behavior.
7. Define raw JSONL archive behavior.
8. Define migration numbering and compatibility.
9. Index only fields justified by query patterns.

### Initial tables

**projects:** `id`, `name`, `created_at`  
**sessions:** `id`, `project_id`, `source`, `agent_name`, `started_at`, `ended_at`, `status`, `created_at`  
**traces:** `id`, `session_id`, `root_span_id`, `status`, `started_at`, `ended_at`  
**spans:** `id`, `trace_id`, `parent_span_id`, `name`, `kind`, `status`, `started_at`, `ended_at`, `attributes_json`  
**events:** `id`, `trace_id`, `span_id`, `event_type`, `event_time`, `ingested_at`, `source`, `payload_json`  
**schema_migrations:** `version`, `applied_at`

Add annotations/metrics tables only when a concrete feature or query needs them.

## Day 2 — Migrations and database adapter

1. Implement database initialization.
2. Implement migration runner.
3. Add initial schema migration.
4. Add migration version tracking.
5. Add transaction wrapper.
6. Use parameterized SQL.
7. Implement explicit error mapping.
8. Test fresh database creation.
9. Test existing database startup.

Tests: fresh DB, existing DB, migration once, interrupted migration, invalid schema version, permission denied, read-only filesystem, missing DB and corruption where feasible.

## Day 3 — Persistence pipeline

1. Persist project/session metadata.
2. Persist trace and span metadata.
3. Persist events.
4. Define atomicity for event/span writes.
5. Define duplicate handling.
6. Define batch insertion.
7. Define rollback on partial failure.
8. Define what “accepted/acknowledged” means.
9. Add restart recovery tests.

Do not report durable success before the configured persistence guarantee is satisfied.

## Day 4 — Query layer and indexes

Implement project/session/trace/span/event retrieval, stable ordering, pagination and filtering by type/status/time/source. Add indexes based on query patterns and inspect query plans. Avoid N+1 query behavior.

Edge cases: empty result, unknown ID, invalid pagination, large result set, same timestamps, deleted records, incomplete trace, late event, invalid filter and query resource limits.

## Day 5 — Storage resilience

Test transaction rollback, restart, duplicate import, concurrent readers/writers within chosen SQLite mode, lock contention, disk-full behavior where practical, retention/deletion, archive consistency and representative insert/query benchmarks. Document backup and recovery limitations.

### Week 3 deliverables

- Storage abstraction and SQLite schema/migrations.
- Persistence pipeline and query layer.
- Indexes and restart/recovery tests.
- Storage benchmarks.
- `docs/storage-design.md`.
- `docs/backup-and-retention.md`.

### Week 3 exit gate

A trace can be imported, persisted, survive restart and be retrieved. Duplicate imports do not create duplicate logical events. Transaction behavior is tested. Migrations are versioned. Queries are stable and paginated. Storage failures do not produce false success.

---

# Week 4 — Local HTTP API and CLI

**Objective:** Make AgentTrace usable without a frontend.

## Day 1 — API contract

Initial routes (implement only those required by the first workflows):

| Method | Route | Purpose |
|---|---|---|
| GET | `/v1/health` | Health/status |
| POST | `/v1/events` | Ingest events |
| POST | `/v1/imports` | Import supported data |
| GET | `/v1/projects` | List projects |
| GET | `/v1/sessions` | List sessions |
| GET | `/v1/sessions/{id}` | Session detail |
| GET | `/v1/traces` | List/filter traces |
| GET | `/v1/traces/{id}` | Trace detail |
| GET | `/v1/traces/{id}/spans` | Span list/tree |
| GET | `/v1/traces/{id}/events` | Event list |
| GET | `/v1/metrics/overview` | Basic aggregates |
| GET | `/v1/export/{id}` | Export supported data |

Define request/response schemas, status codes, error format, pagination, filtering, payload limits and timeouts. Bind to localhost by default.

## Day 2 — HTTP server

Implement router, request parsing, validation, serialization, error handling, localhost binding, payload limits and graceful shutdown. Test malformed JSON, unsupported methods, invalid IDs, missing resources, database failures and oversized payloads.

## Day 3 — CLI

Initial command UX:

```text
agenttrace init
agenttrace serve
agenttrace import <file.jsonl>
agenttrace projects list
agenttrace sessions list
agenttrace sessions show <session-id>
agenttrace traces list
agenttrace traces show <trace-id>
agenttrace traces export <trace-id>
agenttrace doctor
agenttrace version
```

Use only verified Blood CLI APIs. Provide useful help, predictable exit codes, readable errors, optional machine-readable JSON and progress for large imports. Do not leak secrets.

## Day 4 — Import workflow and operations

1. Read JSONL line by line.
2. Report malformed line numbers.
3. Define fail-fast vs continue-on-error behavior.
4. Produce import summary.
5. Define import idempotency.
6. Support dry-run validation if practical.
7. Add progress for large files.
8. Handle cancellation.
9. Implement graceful server shutdown.
10. Add local configuration.

## Day 5 — API/CLI integration and documentation

Test import through CLI, query through API, persistence after restart, malformed line handling, partial imports, exit codes, API error contracts and localhost-only default binding.

### Week 4 deliverables

- Local HTTP API and CLI.
- JSONL import.
- API contract, CLI and integration tests.
- API, CLI and configuration documentation.
- `docs/troubleshooting.md`.

### Week 4 exit gate

A developer can start the local service, import JSONL, list sessions, inspect a trace, export it and restart without losing acknowledged data.

---

# Week 5 — Dashboard

**Objective:** Build a usable UI on stable API contracts. The dashboard consumes the core; it does not reimplement it.

## Day 1 — Frontend foundation

1. Create React + TypeScript app.
2. Configure build and dev scripts.
3. Add Mantine.
4. Configure routing.
5. Configure typed API client.
6. Define API types from documented contracts.
7. Add loading, error and empty states.
8. Add accessible navigation/layout.
9. Configure lint, type checks and tests.

Initial screens: Overview, Projects, Sessions, Trace detail and Settings.

## Day 2 — Overview and session explorer

Overview: total sessions, traces, errors, recent activity and data-backed event trends.

Session explorer: search, filters, pagination, status, agent/source, timestamps, duration, event count and error indicator.

Test loading, empty state, API failure, pagination boundaries, search behavior, invalid date filters and large lists.

## Day 3 — Trace detail and waterfall

Build trace header, status, duration, span tree, timeline/waterfall, event list, error details and attributes inspector.

Interactions: select span, expand/collapse children, filter event types, jump to error, copy IDs, search within trace and inspect normalized event data.

Test missing/late parent, multiple roots, incomplete span, zero/invalid duration, equal timestamps, large trace and unknown event types.

## Day 4 — Tool inspector and file activity

Tool inspector: name, start/end, duration, status, safe argument/output preview, error and parent/child context.

File activity shows metadata only by default: path subject to privacy policy, operation type, timestamp and related command/tool. Do not capture file contents by default.

## Day 5 — Frontend QA

Test components, API integration, loading/empty/error states, search, filtering, pagination, large trace rendering, keyboard navigation, responsive layout and accessibility. Add an end-to-end import-to-trace-inspection test. Check bundle and render performance.

### Week 5 deliverables

- React dashboard.
- Overview and session explorer.
- Trace detail/waterfall.
- Tool inspector and file activity metadata view.
- Frontend and end-to-end tests.
- Screenshots and short demo.

### Week 5 exit gate

A developer can import a trace and inspect its session, timeline, spans, tools and errors. The UI handles empty, loading, error and large-trace states and distinguishes observed from inferred data.

---

# Week 6 — Coding-agent integrations

**Objective:** Connect AgentTrace to real coding-agent session data. Integrations must be based on documented formats and sanitized fixtures.

Do not assume providers expose identical formats or stable APIs. For each provider, check official docs, determine whether the format is public/stable or internal, record source/version, create sanitized fixtures, implement an isolated adapter and test malformed/version-drift cases.

## Day 1 — Adapter framework

1. Define adapter interface.
2. Define provider/source identity.
3. Define format version detection.
4. Define import result/error model.
5. Define fixture naming and provenance.
6. Define unknown-field handling.
7. Define compatibility policy.
8. Add golden fixture test harness.

**Deliverable:** reusable adapter framework.

## Day 2 — Claude Code importer

Investigate documented Claude Code session/transcript information and real local examples. Map only fields actually available: session, messages, tool calls/results, errors, usage metadata and file activity where explicitly represented or safely derived.

Test normal session, multiple tool calls, tool failure, interruption, missing fields, unknown events, large session, truncated JSONL, duplicate import and redaction.

## Day 3 — Codex importer

Investigate actual supported Codex session/export formats and versioning. Do not reuse the Claude parser with a different provider label. Verify session IDs, messages, tool execution, command details, usage and file changes individually.

Test normal session, tool call, command, error, incomplete record, unknown event, format version drift, duplicate import, large transcript and redaction.

## Day 4 — OpenCode importer and comparison

Investigate actual OpenCode event/session storage and export interfaces. Map verified information to canonical events. Do not fabricate unsupported fields.

| Capability | Claude Code | Codex | OpenCode |
|---|---|---|---|
| Session identity | Verify | Verify | Verify |
| Messages | Verify | Verify | Verify |
| Tool calls/results | Verify | Verify | Verify |
| Command details | Verify | Verify | Verify |
| File changes | Verify | Verify | Verify |
| Token usage | Verify | Verify | Verify |
| Stable format/version | Verify | Verify | Verify |

This is an investigation checklist, not a compatibility claim.

## Day 5 — Integration QA and docs

Test all adapters against golden fixtures, malformed/truncated files, duplicate imports, format-version mismatch, redaction and large files. Document supported versions, supported/unsupported fields, privacy behavior and limitations.

### Week 6 deliverables

- Adapter framework.
- At least one verified real integration.
- Additional provider importers only if formats are verified.
- Sanitized fixture corpus and golden tests.
- Provider compatibility/limitations documentation.

### Week 6 exit gate

At least one real agent session imports, normalizes, persists and appears in the dashboard. Every displayed field has known provenance. Unsupported details are not fabricated.

---

# Week 7 — Intelligence and analytics

**Objective:** Turn raw events into useful, explainable debugging insights.

## Day 1 — Timing and latency analysis

Implement session, trace, span, tool and LLM durations; time between operations; slowest spans; duration by operation type.

Rules: use source timestamps; label missing end times; handle clock skew and invalid durations; distinguish ingestion delay from execution latency; document percentile calculations and minimum sample requirements.

Tests: zero duration, missing start/end, end before start, clock skew, equal timestamps, late event, large trace and no timing data.

## Day 2 — Retry and repeated-operation detection

Use evidence such as same tool, same/similar safe input fingerprint, parent context, temporal proximity and explicit retry metadata. Similar commands alone do not prove a retry.

Detect exact repeated commands, repeated identical tool calls, repeated failures and repeated operations with no visible progress. Label heuristic output “possible repetition” or “likely retry”, not certainty.

Tests: legitimate repeated read, actual retry, similar but different command, same command in different sessions, missing/redacted arguments and concurrent duplicate calls.

## Day 3 — Token and cost analytics

Capture token usage only when source telemetry supplies it: input, output, cached and reasoning tokens where reported, model/provider identity and timestamp.

Do not infer exact token counts from character length. Use versioned pricing configuration with provider, model, effective date, input/output/cached rates, currency, source URL and retrieval date. Label cost as estimated. If usage or pricing is unavailable, show unknown.

Tests: missing usage, unknown model, alias, pricing date boundary, currency rounding, cached tokens, zero/invalid values and pricing updates.

## Day 4 — Failure and anomaly analysis

Start with deterministic rules for error counts, failed tools, repeated failures, long operations, incomplete spans, sessions without completion, high retry counts and possible loops. Avoid machine-learning anomaly claims in v0.1.0.

Test false positives, missing events, incomplete sessions, expected repetition, high-volume traces, no baseline and outlier values.

## Day 5 — Analytics UI and performance

Add overview metrics, session comparison, latency breakdown, retry annotations, token/cost summary, filters and export report. Test calculations and profile expensive aggregation. Document formulas and provenance for every metric.

### Week 7 deliverables

- Timing engine.
- Retry/repetition heuristics.
- Token analytics and cost estimator.
- Failure analysis.
- Analytics UI.
- Calculation tests.
- `docs/analytics-methodology.md`.

### Week 7 exit gate

Every metric is reproducible from stored events, has documented semantics, handles missing data and is accurately labeled. Heuristics are not presented as facts.

---

# Week 8 — QA and public release

**Objective:** Turn the working product into a release candidate that developers can install, use, understand and trust.

## Day 1 — Full regression and bug bash

1. Run clean setup from documentation.
2. Run all unit tests.
3. Run all property tests.
4. Run integration tests.
5. Run frontend tests.
6. Run end-to-end flows.
7. Test import-to-dashboard workflow.
8. Test restart/recovery.
9. Test malformed and oversized input.
10. Triage defects.

Severity:

| Priority | Meaning | Release policy |
|---|---|---|
| P0 | Data loss or security breach | Must fix |
| P1 | Core workflow broken | Must fix |
| P2 | Major feature degraded | Fix or explicitly defer |
| P3 | Cosmetic/minor | May defer |

No known P0/P1 issues at release.

## Day 2 — Security and privacy review

Review secret redaction, prompt/tool privacy, file paths, path traversal, SQL parameterization, payload limits, localhost binding, error/log leakage, dependency vulnerabilities/licenses, unsafe imports and retention/deletion.

Test secrets in command arguments and nested JSON, authorization headers, cookies/tokens, malicious paths, oversized records, deeply nested JSON, invalid encoding and unintended network exposure.

Do not use unaudited Blood crypto/TLS. Do not claim compliance certification or tamper-proof audit logs.

## Day 3 — Performance and reliability

Representative datasets:

| Dataset | Events |
|---|---:|
| Small | 1,000 |
| Medium | 100,000 |
| Large | 1,000,000, if resources permit |

Measure import, parse, normalize, correlation, persistence throughput, query latency, memory and dashboard rendering. Record machine, OS, CPU, RAM, compiler/build mode, data shape, warm-up, duration, concurrency, durability settings, run count and exact commands.

Test process termination during import, database lock, disk-full where feasible, corrupt JSONL, partial import, duplicate import, cancellation, graceful shutdown and restart recovery.

Initial engineering targets are hypotheses, not achieved results: explore 10,000 events/sec ingestion; aim for common local trace lookup under 100 ms; bounded memory; zero silently lost acknowledged events.

## Day 4 — Packaging and documentation

Complete WSL2 setup, pinned Blood version, CLI install, local service startup, configuration, import, privacy/security, troubleshooting, API docs, architecture diagrams, screenshots, demo GIF, changelog and known limitations. Add Docker only if it improves installation without unnecessary complexity.

README outline:

1. Product headline and problem.
2. Demo/screenshots.
3. Features.
4. Quick start.
5. Installation.
6. Supported integrations.
7. Privacy model.
8. Architecture.
9. Reproducible benchmarks.
10. Roadmap.
11. Contributing.
12. License and limitations.

## Day 5 — Release candidate and v0.1.0 decision

- [ ] Version and changelog consistent.
- [ ] Clean installation verified.
- [ ] Compiler/dependency versions documented.
- [ ] Core tests pass.
- [ ] Frontend tests pass.
- [ ] End-to-end workflow passes.
- [ ] Security review complete.
- [ ] No known P0/P1 issues.
- [ ] Migrations tested.
- [ ] Privacy defaults verified.
- [ ] Documentation complete.
- [ ] Sample fixtures synthetic or approved.
- [ ] License and dependency notices checked.
- [ ] Known limitations documented.
- [ ] Release package tested.

Publish/tag/release only when explicitly authorized.

### Week 8 deliverables

- Release candidate.
- Regression report.
- Security/privacy report.
- Benchmark report.
- Installation/package documentation.
- README and demo.
- Changelog and known issues.
- v0.1.0 readiness decision.

### Week 8 exit gate

A new developer can follow the documentation, install AgentTrace, import a supported session, inspect its trace, understand limitations and verify that private data is not silently sent to a cloud service.

---

## 12. Cross-cutting quality strategy

### Test pyramid

```text
               E2E
        Critical user journeys
             /      \\
        API/Contract tests
          /          \\
       Integration tests
        /              \\
            Unit tests
      Property/state tests
```

Do not chase a vanity coverage percentage. Prioritize behavior, invariants, failure paths and user journeys.

### Test focus by subsystem

| Subsystem | Required test focus |
|---|---|
| Parser | malformed, empty, large, Unicode, nested |
| Validator | missing fields, wrong types, boundaries |
| Normalizer | determinism, provenance, redaction |
| Correlation | parents, cycles, late events, ordering |
| Deduplication | repeat import, ID collisions |
| Storage | migrations, rollback, restart, lock |
| API | validation, pagination, errors, limits |
| CLI | exit codes, malformed files, cancellation |
| Adapters | fixtures, version drift, truncation |
| Analytics | missing data, false positives, formulas |
| Dashboard | loading, empty, error, large trace |
| Security | secrets, paths, payload limits, local bind |

### AgentTrace's own observability

Useful internal metrics: events received/accepted/rejected, import duration, queue depth if a queue exists, DB write failures, query duration, adapter parse failures and memory usage where available. Do not include raw prompts/tool payloads in operational logs by default.

---

## 13. GitHub and open-source growth

Before launch:

- Clear README and demo.
- Reproducible setup.
- Architecture diagram.
- Contribution guide.
- Issue templates.
- Security policy.
- Code of conduct where appropriate.
- CI for formatting, tests and builds.
- Benchmark methodology.
- Honest pre-alpha/Blood compatibility limitations.

After launch:

1. Publish a technical article about the Blood core.
2. Publish an import-and-debug demo.
3. Share integration examples.
4. Ask coding-agent communities for feedback.
5. Create good-first-issue tasks.
6. Publish regular release notes.
7. Prioritize installation success and issue response.

GitHub stars are an outcome, not a quality metric.

---

## 14. Suggested repository structure

```text
agenttrace/
├── AGENTS.md
├── CLAUDE.md
├── README.md
├── LICENSE
├── CONTRIBUTING.md
├── SECURITY.md
├── CHANGELOG.md
├── ROADMAP.md
├── .gitignore
├── apps/
│   ├── dashboard/
│   └── cli/
├── core/
│   └── blood/
│       ├── src/
│       │   ├── event/
│       │   ├── parser/
│       │   ├── validation/
│       │   ├── normalization/
│       │   ├── correlation/
│       │   ├── analytics/
│       │   ├── storage/
│       │   └── query/
│       └── tests/
├── adapters/
│   ├── claude-code/
│   ├── codex/
│   ├── opencode/
│   └── opentelemetry/
├── sdks/
│   ├── python/
│   └── node/
├── schemas/
│   ├── events/
│   └── api/
├── tests/
│   ├── fixtures/
│   ├── integration/
│   ├── contract/
│   └── e2e/
├── docs/
│   ├── architecture/decisions/
│   ├── development/
│   ├── api/
│   ├── integrations/
│   ├── security/
│   └── releases/
├── benchmarks/
├── scripts/
├── docker/
└── .github/workflows/
```

This is a logical layout. Adapt it to Blood's actual package/module conventions after Week 1. Do not assume Rust Cargo conventions apply.

---

## 15. AI coding-agent workflow

### Suggested responsibilities

**Claude Code — primary implementation agent**

- Implements assigned tasks.
- Adds tests.
- Runs checks.
- Updates docs.
- Reports evidence.

**Antigravity — workspace and review agent**

- Inspects task scope and architecture.
- Reviews workflows/UI when relevant.
- Independently reviews diffs.
- Identifies missing edge cases.
- Checks acceptance criteria.

These are suggested roles, not permission for both agents to edit the same files concurrently.

### Safe collaboration

1. One agent owns a task and its files.
2. The other reviews after implementation.
3. No simultaneous edits to the same files.
4. Handoffs include changed files, decisions, test output and unresolved issues.
5. Review the actual diff and actual test output.
6. Conflicting designs require a decision before merge.

### Prompt template for every implementation task

```text
Read AGENTS.md and CLAUDE.md first.

TASK
[Describe one specific task.]

REQUIREMENTS
[List observable expected behavior.]

ACCEPTANCE CRITERIA
[List conditions that must be true.]

MANDATORY WORKFLOW
1. Inspect repository state and relevant code.
2. Analyze impact and dependencies.
3. Identify risks and edge cases.
4. Propose a small design and implementation plan.
5. Define tests before/alongside coding.
6. Implement only the agreed scope.
7. Run relevant unit, property, integration and regression tests.
8. Run compile/build, lint and static checks where applicable.
9. Review the actual diff for security, privacy and compatibility.
10. Update documentation.
11. Report exact commands and results.

RULES
- Do not invent Blood APIs.
- Verify unfamiliar APIs against the pinned compiler.
- Do not weaken or delete tests to get a green result.
- Do not claim checks passed unless they were run.
- Do not modify unrelated files.
- Do not commit, push or release unless asked.

Before coding, show the plan and edge-case test matrix.
After coding, provide the evidence-based completion report required by AGENTS.md.
```

### Independent review prompt

```text
Review the implementation as a senior engineer. Do not edit first.

Inspect the actual diff and test output. Look for:
- Requirement gaps and missing edge cases.
- Data loss or duplicate processing.
- Concurrency and ordering bugs.
- Memory/resource leaks.
- Security and privacy problems.
- API/schema compatibility and migration issues.
- Weak or missing tests.
- Documentation drift.

For each finding, provide severity, affected file/line,
failure scenario and recommended fix.
Do not report speculation as a confirmed defect.
Do not approve until critical findings are resolved or explicitly accepted.
```

---

## 16. Weekly status tracking

Maintain `ROADMAP.md` in the repository:

```markdown
# Current status

Current week:
Current milestone:
Current branch:
Pinned Blood version:

## Acceptance criteria
- [ ] ...

## Completed
- ...

## In progress
- ...

## Blocked
- ...

## Known risks
- ...

## Decisions made
- Link ADRs

## Next task
- ...

## Gate status
PASS / BLOCKED
```

Record planned vs completed work, test results, bugs, risks, ADRs, benchmark evidence, deferred scope and gate decision. A week is not complete just because the calendar says so.

---

## 17. Final release definition

AgentTrace v0.1.0 is ready only when:

1. A developer can reproduce the setup.
2. The pinned Blood core compiles.
3. The core parses, validates and correlates supported events.
4. Trace data persists and survives restart.
5. Import and query work through CLI/API.
6. At least one verified coding-agent format imports correctly.
7. The dashboard supports the core inspection workflow.
8. Privacy and redaction defaults work.
9. Tests cover core behavior and critical failures.
10. No known critical/high-severity release blocker remains.
11. Documentation explains installation, use, supported formats and limitations.
12. Benchmarks are reproducible and honestly described.

If a feature is incomplete, defer it explicitly or do not claim it is supported.

## Final engineering rule

**For every prompt: Understand → Inspect → Analyze → Design → Plan edge-case tests → Implement → Test → Regression check → Review security/compatibility → Document → Report evidence.**

The goal is not to generate the most code in eight weeks. The goal is to build a product another developer can install, understand, trust, test, extend and contribute to.
