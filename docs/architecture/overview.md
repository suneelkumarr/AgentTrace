# AgentTrace Architecture Overview

AgentTrace is an observability, tracing, and analytics platform for AI agents.

## High-Level Architecture

```text
              AI APPLICATIONS
       Python | Node.js | Other
                  |
                  v
          AGENTTRACE SDK
       OpenTelemetry / JSONL
                  |
                  v
          INGESTION LAYER
        HTTP API / Local IPC
                  |
                  v
          BLOOD CORE ENGINE
       +----------------------+
       | Event Parser         |
       | Event Validator      |
       | Trace Correlator     |
       | Metrics Aggregator   |
       | Anomaly Detector     |
       +----------------------+
                  |
                  v
          STORAGE ENGINE
       +----------------------+
       | SQLite               |
       | Event Archive        |
       | Indexed Metadata     |
       +----------------------+
                  |
          +-------+-------+
          |               |
          v               v
      REST API       Query Engine
          |               |
          +-------+-------+
                  |
                  v
           WEB DASHBOARD
         React + TypeScript
```

## Layer Breakdown & Repository Mapping

### 1. AI Applications
- **Purpose:** Agent workloads written in Python, Node.js, or other languages emitting trace events.
- **Repository:** [`examples/`](../../examples/) (`python-agent/`, `node-agent/`, `multi-agent/`)

### 2. AgentTrace SDK
- **Purpose:** Instruments agent runs and exports telemetry over OpenTelemetry or JSONL using a shared event contract.
- **Repository:**
  - [`sdks/python/`](../../sdks/python/)
  - [`sdks/node/`](../../sdks/node/)
  - [`integrations/opentelemetry/`](../../integrations/opentelemetry/)
  - [`packages/event-schema/`](../../packages/event-schema/)

### 3. Ingestion Layer
- **Purpose:** Receives incoming telemetry events via HTTP API or local IPC channels and forwards them to the core engine.
- **Repository:** [`crates/agenttrace-core/src/ingestion/`](../../crates/agenttrace-core/src/ingestion/)

### 4. Blood Core Engine
- **Purpose:** Processes raw events into structured, correlated, and analyzed trace data.
- **Entry Point:** [`crates/agenttrace-core/src/main.blood`](../../crates/agenttrace-core/src/main.blood)
- **Modules:**
  - **Event Parser:** [`crates/agenttrace-core/src/parser/`](../../crates/agenttrace-core/src/parser/)
  - **Event Validator & Normalizer:** [`crates/agenttrace-core/src/normalization/`](../../crates/agenttrace-core/src/normalization/)
  - **Trace Correlator:** [`crates/agenttrace-core/src/correlation/`](../../crates/agenttrace-core/src/correlation/)
  - **Metrics Aggregator:** [`crates/agenttrace-core/src/analytics/`](../../crates/agenttrace-core/src/analytics/)
  - **Anomaly Detector:** [`crates/agenttrace-core/src/anomaly/`](../../crates/agenttrace-core/src/anomaly/)

### 5. Storage Engine
- **Purpose:** Persists structured trace records in SQLite alongside raw event archives and indexed metadata for fast lookups.
- **Repository:** [`crates/agenttrace-core/src/storage/`](../../crates/agenttrace-core/src/storage/)

### 6. REST API & Query Engine
- **Purpose:** Exposes trace data, metrics, and anomaly insights over HTTP endpoints and structured query execution.
- **Repository:**
  - **REST API:** [`crates/agenttrace-core/src/api/`](../../crates/agenttrace-core/src/api/)
  - **Query Engine:** [`crates/agenttrace-core/src/query/`](../../crates/agenttrace-core/src/query/)

### 7. Web Dashboard
- **Purpose:** Interactive React + TypeScript UI for inspecting traces, metrics, and anomalies.
- **Repository:** [`apps/dashboard/`](../../apps/dashboard/)

## Architecture Decisions & Specifications

- **[Technical Architecture](technical-architecture.md):** Detailed design of the Blood Core Engine, SQLite/JSONL/Filesystem storage schema, and React + TypeScript + Mantine UI dashboard.
- **[Repository Structure](repository-structure.md):** Monorepo layout and module conventions (including `crates/` naming note for Blood).
- **[REST API (`v1`)](../api/rest-api.md):** Thin HTTP API endpoints exposing `agenttrace-core`.
- **[Event Schema (`v1`)](../../packages/event-schema/README.md):** Versioned normalized event contract aligned with OpenTelemetry and OpenInference, with pre-persistence redaction rules.
- **[8-Week Implementation Plan](implementation-plan.md):** Week-by-week delivery milestones targeting `v0.1.0`.
- **[Testing & Performance Strategy](testing-and-performance.md):** Benchmark targets, testing layers (unit, property, model checking, integration, E2E, load), and session state invariants.
- **[Milestone 001: Blood Core Feasibility Spike](milestone-001-blood-spike.md):** First implementation milestone checklist and acceptance criteria.
- **[GitHub & Open-Source Growth Strategy](../contributing/github-strategy.md):** README presentation checklist, growth activities, and article topics.
- **[Agentic Engineering Workflow](../contributing/agentic-workflow.md):** Role responsibilities (Architect, Implementer, Tester, Reviewer, Documenter) and merge gates.
- **[ADR-001: Blood Core Engine and React + TypeScript Dashboard](adr-001-core-and-frontend-stack.md):** Blood owns the high-performance event processing and analysis core; Python and Node.js are initially SDKs only (not part of the core runtime); the dashboard uses React and TypeScript for its mature frontend ecosystem.
- **[ADR-003: Declarative Plugin Architecture](decisions/ADR-003-declarative-plugin-architecture.md):** External importer plugins are versioned field-mapping manifests, not executable code; AgentTrace retains ID scoping, canonical validation, redaction, bounds, and persistence.
- **[ADR-004: HTTP Authentication and Browser Boundary](decisions/ADR-004-http-authentication-boundary.md):** Loopback stays zero-configuration behind Host/Origin/fetch-metadata checks; any `0.0.0.0` bind requires an environment-provided bearer token.
