# REST API (`v1`)

The AgentTrace backend exposes `agenttrace-core` through a thin HTTP service bound to `127.0.0.1` by default (`--host 0.0.0.0` is available explicitly for containers). Business logic, correlation, validation, redaction, and aggregation stay in the Blood core engine.

## Endpoints (All 18 `v1` Routes)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/v1/health` | Health and version check |
| `POST` | `/v1/events` | Ingest single normalized event (validates & redacts before persistence) |
| `GET` | `/v1/events` | List merged recent events across projects (`project_id`, `session_id`, `trace_id`, `event_type`, `q`, `limit`, `offset`), newest ingested first |
| `POST` | `/v1/events/jsonl` | Ingest multi-line canonical JSONL events |
| `POST` | `/v1/traces` | Ingest batch JSON trace lines (`BatchTracesRequest`) |
| `POST` | `/v1/import/{provider}` | Import provider JSONL (`claude-code`, `codex`, `opencode`, `canonical`) |
| `GET` | `/v1/projects` | List projects (`q`, `limit`, `offset`) |
| `GET` | `/v1/sessions` | List sessions (`project_id`, `q`, `limit`, `offset`) |
| `GET` | `/v1/sessions/{id}` | Get session metadata and its traces |
| `DELETE` | `/v1/sessions/{id}` | Delete session and its traces, spans, and events |
| `GET` | `/v1/sessions/{id}/intelligence` | Get repeated-command heuristics, distinct failure categories, outcome confidence/coverage, latency percentiles, bottleneck share, and source-event provenance |
| `GET` | `/v1/sessions/compare` | Compare two sessions (`left`, `right`) |
| `GET` | `/v1/traces` | List traces (`session_id`, `status`, `q`, `limit`, `offset`) |
| `GET` | `/v1/traces/{id}` | Get full trace details (`trace`, `spans`, `events`) |
| `GET` | `/v1/export/{id}` | Export trace as downloadable JSON attachment |
| `GET` | `/v1/export/{id}/report` | Export a privacy-preserving debugging report for a trace; markdown by default (`text/markdown; charset=utf-8`), standalone HTML with `?format=html` (`text/html; charset=utf-8`); 400 for an invalid format and 404 when unknown |
| `GET` | `/v1/metrics/overview` | Aggregate overview counts |
| `POST` | `/v1/cost/estimate` | Estimate token cost from a validated dated `ModelPrice` table; optional `as_of_date` selects the latest price effective on or before that date, and unavailable pricing returns `estimated_usd: null` with a status and reason |
