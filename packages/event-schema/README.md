# AgentTrace Event Schema (`v1`)

Every integration and SDK must normalize telemetry into this versioned event structure before ingestion and persistence. This document and [`schema.v1.json`](schema.v1.json) are the shared contract for producers, provider importers, storage, analytics, and the dashboard.

## Design Principles

- **Versioned:** Events carry a `schema_version` (currently `"1.0"`).
- **Scoped Provider IDs:** Provider importers scope `session_id` and `trace_id` as `<provider>:<project_id>:<provider_session_id>`, and `event_id`, `span_id`, and `parent_span_id` as `<provider>:<project_id>:<provider_session_id>:<provider_event_id>`. Canonical IDs are producer-owned and are not rewritten; canonical producers should namespace their IDs.
- **Canonical metadata wins:** Typed nested `agent`, `llm`, `tool`, and `operation` metadata is the source of truth. Legacy string attributes are compatibility fallbacks only.
- **Event type describes the operation; status describes the outcome:** A failed shell command is `command.executed` with `operation.status = "error"` and a non-zero `operation.exit_code`. `tool.failed`, `span.failed`, and `exception.raised` remain available when failure is the operation itself or no more specific operation kind exists.
- **Unavailable is not zero:** Missing duration, token usage, model, command, or pricing must remain unavailable in analytics. Malformed legacy numeric attributes are excluded and reported as invalid rather than guessed.
- **Redaction before persistence:** Secrets are redacted before storage. Canonical token counts are numeric usage fields, not credentials; only plain unsigned integers pass the token-count allowlist.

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
  "event_type": "command.executed",
  "timestamp": "2026-12-27T10:00:00Z",
  "agent": { "name": "coding-agent", "provider": "custom" },
  "tool": { "name": "terminal" },
  "operation": {
    "status": "error",
    "duration_ms": 1200,
    "command": "npm test",
    "exit_code": 1
  },
  "attributes": { "source": "custom-producer" }
}
```

At ingestion, canonical metadata is flattened into reserved string attributes (`duration_ms`, `model`, `input_tokens`, `output_tokens`, `command`, `operation_status`, `provider`, `agent_name`, `tool_name`, and `exit_code`) for storage and query compatibility. Each flattened value also records provenance in a sibling `*_source` attribute, such as `duration_ms_source = "operation.duration_ms"` or `duration_ms_source = "attributes.duration_ms"` for a legacy fallback.

## Canonical Field Precedence

| Concept | Canonical location and precedence | Legacy attribute fallback |
|---|---|---|
| Duration | `operation.duration_ms` > `tool.duration_ms` > `llm.duration_ms` | `attributes.duration_ms`, then `operation.duration_ms`, `tool.duration_ms`, `llm.duration_ms`, or `elapsed_ms` string attributes |
| Input tokens | `llm.input_tokens` | `attributes.input_tokens`, `gen_ai.usage.input_tokens`, `gen_ai.usage.prompt_tokens`, `prompt_tokens`, or `input_token_count` |
| Output tokens | `llm.output_tokens` | `attributes.output_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.usage.completion_tokens`, `completion_tokens`, or `output_token_count` |
| Model | `llm.model` | `attributes.model`, `gen_ai.response.model`, `gen_ai.request.model`, `llm.model_name`, or `model_name` |
| Provider | `operation.provider` > `llm.provider` > `agent.provider` | `attributes.provider`, `gen_ai.system`, `llm.provider`, or `provider_name` |
| Command | `operation.command` > `tool.command` | `attributes.command`, `operation.command`, or `tool.command` |
| Exit code | `operation.exit_code` > `tool.exit_code` | `attributes.exit_code`, `operation.exit_code`, or `tool.exit_code` |
| Operation status | `operation.status` > `tool.status` > `llm.status` | `attributes.operation_status`, dotted status attributes, non-session `attributes.status`, a valid `exit_code`, then the event type |
| Agent name | `agent.name` | `attributes.agent_name` or `agent.name` |
| Tool name | `tool.name` | `attributes.tool_name` or `tool.name` |

`attributes.source` and `attributes.source_format` identify the producer/importer format. They are not automatically treated as the model or operation provider.

## Operation Status Vocabulary

Canonical status values are `running`, `success`, `error`, `cancelled`, and `unknown`. Legacy values are normalized as follows: `ok`, `succeeded`, `completed`, and `complete` become `success`; `failed` and `failure` become `error`; `started`, `in_progress`, and `in-progress` become `running`; `canceled` becomes `cancelled`. Other non-empty values are preserved lower-cased and treated as unknown by analytics rather than assumed successful.

If no status is supplied, a valid non-zero exit code implies `error`, a zero exit code implies `success`, failure event types imply `error`, start/request event types imply `running`, and completion event types imply `success`. `command.executed` without a status or valid exit code has unknown outcome.

## Canonical Event Types

- Session: `session.started`, `session.completed`, `session.interrupted`
- Agent: `agent.started`, `agent.completed`
- LLM: `llm.request`, `llm.response`
- Tool: `tool.started`, `tool.completed`, `tool.failed`
- File: `file.created`, `file.modified`, `file.deleted`
- Command: `command.executed`
- Span and exception: `span.started`, `span.completed`, `span.failed`, `exception.raised`
- Annotation: `annotation.created`

## Schema Files

- [`schema.v1.json`](schema.v1.json) — JSON Schema (Draft 2020-12) for v1 events
