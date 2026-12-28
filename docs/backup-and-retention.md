# Backup, Retention, and Deletion

## Local Data Location

By default, `agenttrace-core` stores data in `agenttrace.db` in the current working directory (or the path passed to `--db PATH`).

## Backup

Because AgentTrace uses a single local SQLite database file, you can back up your traces by copying the database while `agenttrace-core serve` is stopped (or using `sqlite3 agenttrace.db ".backup backup.db"`).

## Retention & Explicit Deletion

AgentTrace provides explicit session deletion (cascading across `events`, `spans`, `traces`, and `sessions` in a single transaction):

- **CLI:** `agenttrace-core prune <session_id> --db agenttrace.db`
- **HTTP API:** `DELETE /v1/sessions/{id}`

## Export

Individual traces can be exported as portable JSON:
- **CLI:** `agenttrace-core export <trace_id> --db agenttrace.db > trace.json`
- **HTTP API:** `GET /v1/export/{id}`
