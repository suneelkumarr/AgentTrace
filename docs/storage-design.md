# Storage Design

AgentTrace uses **SQLite** via Blood's pure-Blood `bsqlite 0.1.0` package (`src/storage/sqlite.blood`).

## Schema & Versioned Migrations

Migrations are tracked in `schema_migrations (version, applied_at)` and applied transactionally on startup (`init_database`) and ingestion (`persist_events`):

- **v1:** `projects`, `sessions`, `traces`, `spans`, `events`, plus indexes on `sessions(project_id, started_at)`, `traces(session_id, status)`, `spans(trace_id, parent_id)`, and `events(trace_id, session_id, timestamp)`.
- **v2:** Adds `ingested_at` to `events` so ingestion time is stored separately from event time (`timestamp`).
- **v3:** Adds `ended_at` to `sessions`, `traces`, and `spans`.
- **v4:** Adds an `events(ingested_at DESC, timestamp DESC)` index for the merged live stream.

## Consistency & Durability

- All writes execute inside explicit SQLite transactions (`db.transaction`).
- `INSERT OR IGNORE` on primary keys ensures idempotent re-imports.
- **Session completion monotonicity:** Once a session reaches `status = 'completed'`, late or out-of-order events cannot revert it to `'active'`.
- All SQL uses parameterized bindings (`exec_params`, `query_params`).
