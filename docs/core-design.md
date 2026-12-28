# Core Engine Design (`agenttrace-core`)

`agenttrace-core` is the Blood-based event-processing core of AgentTrace.

## Pipeline Stages

1. **Ingestion (`src/ingestion/`):**
   - Bounded JSONL parsing (`ingest_jsonl`) with `max_lines` limit and line-indexed `JsonlError`.
   - Isolated provider adapters (`claude_code.blood`, `codex.blood`, `opencode.blood`) mapping provider records to canonical `AgentEvent` with `source` and `source_format` provenance.
2. **Parser (`src/parser/event.blood`):**
   - Syntactic JSON decoding via `@derive(std.Json)` (`parse_event`, `parse_events_concurrent` via `std.tasks.PoolTasks`).
3. **Validation & Redaction (`src/normalization/normalize.blood`):**
   - Validates non-empty required IDs, canonical `event_type` (19 types), and UTC RFC3339 `timestamp`.
   - Defaults `schema_version` to `"1.0"`.
   - Redacts sensitive keys (`key`, `token`, `secret`, `password`, `auth`, `cookie`, `credential`, `env`) and secret value prefixes (`sk-`, `ghp_`, `gho_`, `Bearer `, `AKIA`, `-----BEGIN `) to `"[REDACTED]"` **before** persistence.
4. **Correlation (`src/correlation/trace.blood`):**
   - `dedup_events`: First-seen deduplication by `event_id`.
   - `correlate_by_trace`: Deterministic grouping by `trace_id`.
   - `find_orphan_span_ids`: Flags missing/late parent spans without discarding child events.
   - `detect_span_cycles`: Detects cycles in parent-child span graphs.

## Lifecycle & Timestamp Rules

- **Scoped provider IDs:** Imported `event_id`, `session_id`, `trace_id`, `span_id`, and `parent_span_id` are prefixed with `<provider>:` (`claude-code:`, `codex:`, `opencode:`) to prevent cross-provider ID collisions.
- **Event-time bounds:** `started_at` and `ended_at` on `sessions`, `traces`, and `spans` are computed via `MIN(timestamp)` and `MAX(timestamp)` across all persisted events, never insertion order.
- **Session lifecycle:** `active` → `interrupted` (unless `completed`) → `completed` (terminal).
- **Trace lifecycle:** `ok` → `error` (terminal).
- **Span lifecycle:** `running` → `ok` (unless `error`) → `error` (terminal).
