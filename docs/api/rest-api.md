# REST API (`v1`)

The AgentTrace backend exposes `agenttrace-core` through a thin HTTP service. Business logic, correlation, validation, and aggregation stay in the Blood core engine rather than in the API layer.

## Endpoints

| Endpoint | Purpose |
|---|---|
| `POST /v1/events` | Receive single normalized event (validates & redacts before persistence) |
| `POST /v1/events/jsonl` | Ingest multi-line JSONL events (validates, redacts, deduplicates, correlates) |
| `POST /v1/traces` | Import trace batch |
| `GET /v1/traces` | List traces |
| `GET /v1/traces/:id` | Get trace details |
| `GET /v1/sessions` | List sessions |
| `GET /v1/metrics/overview` | Aggregate metrics |
| `GET /v1/health` | Health check |
