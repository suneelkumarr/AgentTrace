# Coding Agent Integrations

AgentTrace provides isolated, format-specific importers that normalize coding-agent session transcripts into the canonical `v1` event schema and redact secrets before persistence.

## Supported Formats

| Provider | CLI `--format` | HTTP Endpoint | Sample Fixture |
|---|---|---|---|
| **Canonical** | `canonical` (default) | `POST /v1/events/jsonl` | — |
| **Claude Code** | `claude-code` | `POST /v1/import/claude-code` | [`integrations/claude-code/sample.jsonl`](../../integrations/claude-code/sample.jsonl) |
| **Codex** | `codex` | `POST /v1/import/codex` | [`integrations/codex/sample.jsonl`](../../integrations/codex/sample.jsonl) |
| **OpenCode** | `opencode` | `POST /v1/import/opencode` | [`integrations/opencode/sample.jsonl`](../../integrations/opencode/sample.jsonl) |

## CLI Example

```bash
agenttrace-core import integrations/claude-code/sample.jsonl --format claude-code --db agenttrace.db
agenttrace-core inspect cc_demo_01 --db agenttrace.db
```
