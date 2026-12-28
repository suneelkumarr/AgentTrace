# Changelog

All notable changes to AgentTrace will be documented in this file.

## [0.1.0] — Unreleased (Release Candidate)

### Added
- **Blood Core Engine (`crates/agenttrace-core`):**
  - Canonical v1 event parser, validator, and pre-persistence secret redactor (`normalization/`).
  - Bounded JSONL ingestion (`POST /v1/events/jsonl`) and isolated importers for Claude Code, Codex, and OpenCode (`POST /v1/import/{provider}`).
  - Trace correlation, `event_id` deduplication, orphan-parent detection, and span cycle detection (`correlation/`).
  - Versioned SQLite migrations (v1 + v2 `ingested_at`), parameterized queries, session-completion monotonicity, and explicit session deletion (`storage/`, `query/`).
  - Intelligence engine: repeated command detection, failure categorization, latency summaries, configurable dated model pricing, and session comparison (`anomaly/`, `analytics/`).
  - Thin local HTTP API (`/v1/*`) and CLI (`init`, `serve`, `import --dry-run`, `inspect`, `export`, `sessions`, `overview`, `analyze`, `compare`, `prune`, `doctor`, `version`).
- **Web Dashboard (`apps/dashboard`):**
  - React + TypeScript + Mantine UI with Overview, Sessions Explorer, Traces/Errors, and Trace Detail (Span Waterfall + Span Inspector).
- **Tooling & Docs:**
  - Dockerfiles + `docker-compose.yml`, GitHub Actions CI, 10,000-event release benchmark (`17,953 events/sec`), `AGENTS.md` / `CLAUDE.md` SDLC constitution, and architecture/operations documentation.
