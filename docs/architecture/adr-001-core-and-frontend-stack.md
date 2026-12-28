# ADR-001: Blood Core Engine and React + TypeScript Dashboard

## Status

Accepted

## Context

AgentTrace requires a high-throughput, low-overhead engine for ingesting, parsing, validating, correlating, aggregating, and detecting anomalies in AI agent telemetry. At the same time, it needs an approachable developer integration story across common AI ecosystems and a rich web UI for inspecting traces and metrics.

## Decision

1. **Blood Core Engine:** Blood will own the high-performance event processing and analysis core (`crates/agenttrace-core/`).
2. **Language SDKs Only:** Python and Node.js (`sdks/python/`, `sdks/node/`) will initially serve strictly as instrumentation SDKs, not as part of the core runtime.
3. **React + TypeScript Dashboard:** The web dashboard (`apps/dashboard/`) will use React and TypeScript.

## Consequences

- **Performance & Differentiation:** Keeping all core ingestion, parsing, correlation, analytics, anomaly detection, storage, and query execution in Blood isolates performance-critical paths and keeps Blood as the differentiating core technology.
- **SDK Simplicity:** Python and Node.js SDKs remain lightweight wrappers responsible for capturing and emitting OpenTelemetry or JSONL events to the ingestion layer, avoiding runtime duplication.
- **Frontend Ecosystem:** Using React and TypeScript for the dashboard provides access to a mature UI, charting, and tooling ecosystem without slowing down core engine development.
