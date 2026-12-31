# Backup, Retention, and Deletion

## Local Data Location

By default, `agenttrace-core` stores data in `agenttrace.db` in the current working directory (or the path passed to `--db PATH`).

## Backup

Because AgentTrace uses a single local SQLite database file, you can back up your traces by copying the database while `agenttrace-core serve` is stopped (or using `sqlite3 agenttrace.db ".backup backup.db"`). If `agenttrace.db-wal` or `agenttrace.db-shm` files exist, stop the server first and copy them with the database, or use SQLite's `.backup` command so the backup is transactionally consistent.

To restore, stop the server, replace the database file with the backup copy, and start AgentTrace again. The test suite covers raw-file backup, restore into a separate database, restore over the original database, and continued querying after restore.

## Migration Upgrades

Running `agenttrace-core init --db agenttrace.db`, importing events, persisting events, or deleting a session applies pending SQLite migrations. Older v1, v2, and v3 databases — including databases created by `v0.1.0`, which shipped schema v3 — upgrade to the current v4 schema while preserving existing projects, sessions, traces, spans, and events; v2 `ingested_at` values are preserved, and upgraded databases accept new events. Migration is idempotent.

## Retention & Explicit Deletion

AgentTrace provides explicit session deletion (cascading across `events`, `spans`, `traces`, and `sessions` in a single transaction):

- **CLI:** `agenttrace-core prune <session_id> --db agenttrace.db`
- **HTTP API:** `DELETE /v1/sessions/{id}`

Deletion removes only the target session's events, spans, traces, and session row. Other sessions are preserved, project rows remain, and deleting a missing session removes zero events.

## Export

Individual traces can be exported as portable JSON:
- **CLI:** `agenttrace-core export <trace_id> --db agenttrace.db > trace.json`
- **HTTP API:** `GET /v1/export/{id}`
