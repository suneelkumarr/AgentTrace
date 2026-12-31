# AgentTrace Roadmap

Development is divided into four releases, starting with local-first core observability and expanding into coding-agent forensics, performance intelligence, and ecosystem integrations.

See [AGENTTRACE_8_WEEK_ROADMAP.md](docs/development/AGENTTRACE_8_WEEK_ROADMAP.md).

## Current Status

- **Current release:** `v0.2.0` (2026-12-28)
- **Current milestone:** Release `v0.2.0` canonical event contract and analytics hardening complete
- **Pinned Blood version:** `0.0.25`
- **Gate status:** `PASS` (Blood core `63/63` tests, `0` lint findings; Dashboard `tsc` + `14/14` Vitest + `vite build`; HTTP ingestion boundary, API contract, real-provider, OTLP, upgrade, and SDK checks passed)

---

## Release 0.1 — Core Observability (Released)

| Feature | Description |
|---|---|
| Trace ingestion | Receive agent events (`POST /v1/events`, `/v1/events/jsonl`, `/v1/traces`) |
| Event parser | Parse JSONL and structured events |
| Trace correlation | Group events into sessions & traces, detect orphans & cycles |
| Span tree | Parent-child execution relationships |
| Timeline | Visualize chronological events in Span Waterfall |
| Error tracking | Identify and categorize failed operations |
| Local storage | Persist trace history in SQLite (`bsqlite`) with versioned migrations |
| CLI | `init`, `serve`, `import`, `inspect`, `export`, `sessions`, `overview`, `analyze`, `compare`, `prune`, `doctor`, `version` |

## Release 0.2 — Coding Agent Intelligence (Released)

- Claude Code session importer *(v1 JSONL importer implemented)*
- Codex session importer *(v1 JSONL importer implemented)*
- OpenCode integration *(v1 JSONL importer implemented)*
- Terminal command tracking *(implemented)*
- File change tracking *(implemented)*
- Repeated command detection *(implemented)*
- Session comparison *(implemented)*
- Execution replay *(implemented in trace detail with play/pause, scrubbing, speed control, jump-to-error, cumulative metrics, and waterfall synchronization)*

> **Implementation note:** Implement each importer against documented event formats rather than assuming every coding agent exposes identical telemetry.

## Release 0.3 — Performance Intelligence

- LLM latency breakdown & tool execution latency *(latency summary implemented)*
- Token usage tracking & cost estimation with configurable, dated model pricing *(implemented in core)*
- Retry analysis, bottleneck detection, execution anomaly detection, performance comparisons *(core heuristics implemented)*

## Release 0.4 — Advanced Capabilities

- OpenTelemetry ingestion *(starter OTLP JSON mapper in `integrations/opentelemetry/`)*
- Python SDK & Node.js SDK *(starter zero-dep HTTP clients in `sdks/python/` & `sdks/node/`)*
- Multi-agent visualization *(starter example in `examples/multi-agent/`)*
- MCP server for querying traces *(implemented as a local stdio server in the Blood core with seven read-only query tools)*
- Exportable debugging reports *(trace JSON export and privacy-preserving markdown and standalone HTML reports implemented)*
- Plugin architecture *(implemented as versioned declarative importer manifests with a built-in registry; no executable plugin code)*
- Optional remote team collaboration *(planned)*
