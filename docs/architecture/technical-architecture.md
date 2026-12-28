# Technical Architecture

## A. Blood Core Engine (`crates/agenttrace-core`)

`agenttrace-core` (written in Blood) is the central engine responsible for event processing, trace correlation, high-throughput ingestion, aggregation, query execution, and CLI utilities.

### Core Subsystems

| Subsystem | Responsibilities | Module |
|---|---|---|
| **Ingestion** | Accept JSONL, normalized events, and OTLP-compatible telemetry | [`ingestion/`](../../crates/agenttrace-core/src/ingestion/) |
| **Validation & Normalization** | Validate schemas, redact secrets, and normalize attributes | [`normalization/`](../../crates/agenttrace-core/src/normalization/) |
| **Parser** | Parse raw JSONL and structured agent event payloads | [`parser/`](../../crates/agenttrace-core/src/parser/) |
| **Trace Processing** | Correlate traces, sessions, spans, and events | [`correlation/`](../../crates/agenttrace-core/src/correlation/) |
| **Analytics & Anomaly Detection** | Aggregate metrics, detect retries, and identify anomalies | [`analytics/`](../../crates/agenttrace-core/src/analytics/), [`anomaly/`](../../crates/agenttrace-core/src/anomaly/) |
| **Storage & Query** | Persist events and serve filtered trace queries | [`storage/`](../../crates/agenttrace-core/src/storage/), [`query/`](../../crates/agenttrace-core/src/query/) |
| **HTTP API** | Expose thin REST endpoints over the core engine | [`api/`](../../crates/agenttrace-core/src/api/) |

### Engineering Guidelines for Blood

- Use Blood's **ownership checking**, **structured concurrency**, and **property-based testing** where appropriate.
- Because Blood is pre-alpha, **validate each library and compiler capability with a small spike** before depending on it in production modules.

---

## B. Backend API

Keep the API layer thin by exposing `agenttrace-core` directly over HTTP without duplicating business logic in the API layer.

See [REST API Specification](../api/rest-api.md) for the `v1` endpoint table.

---

## C. Storage Design

### Release 0.1 Storage Layers

- **SQLite:** Trace metadata, sessions, and indexed events
- **JSONL:** Optional raw event archive
- **Filesystem:** Local attachments and export reports

### Proposed Database Tables

| Table | Important Fields |
|---|---|
| `projects` | `id`, `name` |
| `sessions` | `id`, `project_id`, `started_at` |
| `traces` | `id`, `session_id`, `status` |
| `spans` | `id`, `trace_id`, `parent_id` |
| `events` | `id`, `span_id`, `type`, `timestamp` |
| `metrics` | `id`, `trace_id`, `metric_name`, `value` |
| `annotations` | `id`, `trace_id`, `label` |

### Storage Conventions

- Use **stable identifiers** across all entities.
- Store all timestamps in **UTC**.
- Maintain **indexes** on `trace_id`, `session_id`, and `timestamp`.
- Enforce **explicit retention controls**.

---

## D. Frontend (`apps/dashboard`)

- **Stack:** React, TypeScript, and **Mantine UI**

### Main Screens

1. Overview dashboard
2. Projects
3. Sessions explorer
4. Trace details *(signature screen)*
5. Span waterfall
6. Tool-call inspector
7. File changes
8. Error analysis
9. Cost and performance
10. Settings and integrations

### Signature Screen: Trace Details

The **Trace Details** page is the signature screen of AgentTrace and must display:
- Chronological **timeline**
- **Span hierarchy** (parent-child execution tree)
- **Execution metadata**
- **Input / output** payloads
- **Related file changes**

---

## E. Final Technology Decisions

| Layer | Choice |
|---|---|
| Core engine | Blood |
| Frontend | React + TypeScript |
| UI | Mantine |
| Database | SQLite |
| Event format | Versioned JSON |
| Telemetry compatibility | OpenTelemetry / OpenInference |
| SDK | Python + Node.js |
| Desktop packaging | Tauri or native Blood UI, evaluated later |
| Testing | Blood tests + integration tests |
| Deployment | Docker |
| License | Apache-2.0, subject to dependency review |

> **Scope adjustment for Release 0.1:** Start with a local CLI and web dashboard. Do not build desktop packaging, remote collaboration, or a complex distributed ingestion system in the first release.
