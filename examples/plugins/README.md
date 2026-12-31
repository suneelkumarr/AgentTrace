# Declarative Importer Plugin Example

This example imports a simple generic-agent JSONL format without adding code to AgentTrace.

From the repository root:

```bash
agenttrace-core plugins list
agenttrace-core plugins validate examples/plugins/generic-agent.plugin.json
agenttrace-core import examples/plugins/generic-agent.jsonl --plugin examples/plugins/generic-agent.plugin.json --db agenttrace.db
agenttrace-core inspect generic-agent:demo:t1 --db agenttrace.db
```

## Manifest rules

- `schema_version` must be `"1.0"`, `kind` must be `"importer"`, and `input_format` must be `"jsonl"`.
- `version` uses numeric `major.minor.patch` form.
- Required mappings select `event_id`, `project_id`, `session_id`, `trace_id`, `span_id`, and `timestamp`.
- `parent_span_id` is optional. Event type comes from either an `event_type` mapping or a fixed `event_type_value`.
- Mapping paths are bounded dotted paths to scalar string, number, or boolean fields.
- `attributes` maps operational metadata from source fields; `constants` adds fixed operational metadata. Each is limited to 64 entries.
- Prompts, reasoning, assistant text, tool outputs, tokens, credentials, cookies, authorization data, environment data, and other sensitive fields cannot be mapped.
- `source` and `source_format` are reserved and assigned by AgentTrace.
- Manifests are limited to 65,536 bytes and input lines to 1,048,576 bytes.

Plugins contain no executable code and receive no network or filesystem access. AgentTrace scopes session, trace, event, span, and parent-span IDs by plugin and project, then applies canonical validation and secret redaction before persistence. External manifests are accepted only through the local CLI, not HTTP or MCP.

See [ADR-003](../../docs/architecture/decisions/ADR-003-declarative-plugin-architecture.md) for the design rationale and limitations.
