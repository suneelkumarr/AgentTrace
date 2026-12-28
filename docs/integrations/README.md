# Coding Agent Integrations

AgentTrace provides isolated, format-specific importers that normalize coding-agent session transcripts into the canonical `v1` event schema and redact secrets before persistence.

## Supported Formats

| Provider | CLI `--format` | HTTP Endpoint | Sample Fixture |
|---|---|---|---|
| **Canonical** | `canonical` (default) | `POST /v1/events/jsonl` | — |
| **Claude Code** | `claude-code` | `POST /v1/import/claude-code` | [`integrations/claude-code/sample.jsonl`](../../integrations/claude-code/sample.jsonl) |
| **Codex** | `codex` | `POST /v1/import/codex` | [`integrations/codex/sample.jsonl`](../../integrations/codex/sample.jsonl) |
| **OpenCode** | `opencode` | `POST /v1/import/opencode` | [`integrations/opencode/sample.jsonl`](../../integrations/opencode/sample.jsonl) |
| **OpenTelemetry** | `canonical` (via mapper) | `POST /v1/events/jsonl` | [`integrations/opentelemetry/otlp_to_agenttrace.py`](../../integrations/opentelemetry/otlp_to_agenttrace.py) |

## Format Scope & Limitations

- Importers target structured session/event JSONL (`claude-code-jsonl-v1`, `codex-jsonl-v1`, `opencode-jsonl-v1`) verified against synthetic fixtures.
- Local prompt-history files such as `~/.claude/history.jsonl` (`display`, `pastedContents`, `project`, `sessionId`, `timestamp`) and `~/.codex/history.jsonl` (`session_id`, `text`, `ts`) use a separate prompt-history schema without `uuid`/`type` span fields and are **not** supported by the v0.1.0 session importers.

## CLI Example

```bash
agenttrace-core import integrations/claude-code/sample.jsonl --format claude-code --db agenttrace.db
agenttrace-core inspect claude-code:demo-repo:cc_demo_01 --db agenttrace.db
```
