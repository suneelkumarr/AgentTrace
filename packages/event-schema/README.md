# AgentTrace Event Schema (`v1`)

Every integration and SDK must normalize telemetry into this versioned event structure before ingestion and persistence.

## Design Principles

- **Versioned:** Events carry a `schema_version` (currently `"1.0"`).
- **Scoped Provider IDs:** Provider importers scope `session_id` and `trace_id` as `<provider>:<project_id>:<provider_session_id>`, and `event_id`, `span_id`, and `parent_span_id` as `<provider>:<project_id>:<provider_session_id>:<provider_event_id>`. This prevents the same provider-local session or event ID from colliding across providers or projects. Canonical IDs are producer-owned and are not rewritten; canonical producers should namespace their IDs (for example with a project or source prefix).
- **Standards-Aligned:** Adopts **OpenTelemetry** trace concepts (`trace_id`, `span_id`, `parent_span_id`, UTC timestamps, structured attributes) and **OpenInference** semantic conventions where applicable rather than inventing a competing tracing standard.
- **Redaction Before Persistence:** Never store API keys, environment variables, authentication tokens, or complete source files by default. Redaction must run before persistence, with configurable capture policies.

## Normalized Event Structure

```json
{
  "schema_version": "1.0",
  "event_id": "evt_001",
  "project_id": "project_001",
  "session_id": "session_001",
  "trace_id": "trace_001",
  "span_id": "span_001",
  "parent_span_id": null,
  "event_type": "tool.completed",
  "timestamp": "2026-12-27T10:00:00Z",
  "agent": {
    "name": "coding-agent",
    "provider": "custom"
  },
  "tool": {
    "name": "terminal",
    "status": "success",
    "duration_ms": 1200
  },
  "attributes": {
    "command": "npm test"
  }
}
```

## Canonical Event Types

### Session
- `session.started`
- `session.completed`

### Agent
- `agent.started`
- `agent.completed`

### LLM
- `llm.request`
- `llm.response`

### Tool
- `tool.started`
- `tool.completed`
- `tool.failed`

### File Operations
- `file.created`
- `file.modified`
- `file.deleted`

### Commands
- `command.executed`

### Spans & Exceptions
- `span.started`
- `span.completed`
- `span.failed`
- `exception.raised`

## Schema Files

- [`schema.v1.json`](schema.v1.json) — JSON Schema (Draft 2020-12) for v1 events
