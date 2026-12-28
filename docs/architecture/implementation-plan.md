# 8-Week Implementation Plan (Target: `v0.1.0`)

> **Note:** Approximately 8 weeks is an estimate for a strong first public release assuming consistent development time, not a guaranteed delivery schedule.

## Week 1 — Foundation
- Install Blood and pin compiler version.
- Read Blood language and package documentation.
- Create monorepo.
- Test HTTP, JSON, SQL, and filesystem APIs.
- Build a minimal Blood HTTP server.
- Define normalized event schema.
- **Deliverable:** Running foundation

## Week 2 — Event Ingestion
- JSONL importer.
- Event validation.
- Normalization pipeline.
- Trace and span correlation.
- Event deduplication.
- Property-based tests.
- **Deliverable:** Working ingestion engine

## Week 3 — Storage and Query
- SQLite integration.
- Database schema.
- Persistence layer.
- Session queries.
- Trace queries.
- Pagination and filtering.
- **Deliverable:** Persistent trace database

## Week 4 — API and CLI
- HTTP endpoints.
- CLI import command.
- CLI trace inspection.
- Health endpoint.
- Error handling.
- Integration tests.
- **Deliverable:** Usable backend

## Week 5 — Dashboard
- Dashboard layout.
- Sessions explorer.
- Trace waterfall.
- Span detail inspector.
- Error visualization.
- Search and filtering.
- **Deliverable:** First working UI

## Week 6 — Coding Agent Integrations
- Claude Code importer.
- Codex importer.
- OpenCode importer.
- File change tracking.
- Terminal command events.
- Sample agent sessions.
- **Deliverable:** Coding-agent visibility

## Week 7 — Intelligence
- Retry detection.
- Repeated command detection.
- Token and cost analytics.
- Latency analysis.
- Failure categorization.
- Session comparison.
- **Deliverable:** Agent intelligence

## Week 8 — Public Release
- Benchmarking.
- Security review.
- Docker setup.
- Installation documentation.
- Demo video.
- GitHub Actions.
- Release `v0.1.0`.
- **Deliverable:** Public MVP
