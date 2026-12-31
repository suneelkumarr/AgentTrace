# Coding Agent Integrations

AgentTrace provides isolated, format-specific importers that normalize coding-agent session transcripts into the canonical `v1` event schema and redact secrets before persistence.

## Supported Formats

| Provider | CLI `--format` | HTTP Endpoint | Sample Fixture |
|---|---|---|---|
| **Canonical** | `canonical` (default) | `POST /v1/events/jsonl` | — |
| **Claude Code** | `claude-code` | `POST /v1/import/claude-code` | [`integrations/claude-code/sample.jsonl`](../../integrations/claude-code/sample.jsonl) |
| **Codex** | `codex` | `POST /v1/import/codex` | [`integrations/codex/sample.jsonl`](../../integrations/codex/sample.jsonl) |
| **OpenCode** | `opencode` | `POST /v1/import/opencode` | [`integrations/opencode/sample-export.json`](../../integrations/opencode/sample-export.json) |
| **OpenTelemetry** | `canonical` (via mapper) | `POST /v1/events/jsonl` | [`integrations/opentelemetry/otlp_to_agenttrace.py`](../../integrations/opentelemetry/otlp_to_agenttrace.py) |
| **Declarative plugin** | `--plugin <manifest>` | — (local CLI only) | [`examples/plugins/generic-agent.plugin.json`](../../examples/plugins/generic-agent.plugin.json) |

## Format Scope & Limitations

- The Claude Code importer supports real session transcripts from `~/.claude/projects/**/*.jsonl` (`claude-code-transcript-v1`) as well as the legacy synthetic `claude-code-jsonl-v1` fixture format. Metadata records are skipped, split assistant records are deduplicated by message ID for token usage, and `tool_use`/`tool_result` blocks are correlated by tool call ID.
- Claude Code prompts, assistant text, thinking, and tool outputs are not imported. Commands, file paths, model names, token counts, outcomes, and tool durations are imported and pass through pre-persistence secret redaction; the working directory is reduced to a sanitized project name and is not stored as a full path.
- The Codex importer supports real rollout transcripts from `~/.codex/sessions/**/*.jsonl` (`codex-rollout-v1`) as well as the legacy synthetic `codex-jsonl-v1` fixture format. Session and turn context are tracked across records, tool calls are correlated with outputs by call ID, shell exit codes and wall times are parsed, `apply_patch` file actions are extracted without storing patch contents, and token-count records become LLM usage events. Prompts, reasoning, assistant messages, and tool outputs are not imported; the working directory is reduced to a sanitized project name.
- The OpenCode importer supports real session exports from `opencode export [sessionID]` (`opencode-export-v1`), including `--sanitize` exports, as well as the legacy synthetic `opencode-jsonl-v1` fixture format. Assistant messages become LLM usage events, tool parts keep their status, duration, command or file path, and exit code when present, and patch parts become per-file modification events. Prompts, reasoning, assistant text, snapshots, and tool outputs are not imported; the session directory is reduced to a sanitized project name.
- Local prompt-history files such as `~/.claude/history.jsonl` (`display`, `pastedContents`, `project`, `sessionId`, `timestamp`) and `~/.codex/history.jsonl` (`session_id`, `text`, `ts`) use a separate prompt-history schema without the session transcript fields and are **not** supported by the session importers.
- `scripts/validate-real-providers.py` validates the importers end to end against real local sessions: it imports a median-sized Claude Code transcript, a median-sized Codex rollout, and an OpenCode export into temporary databases, checks event/tool/token coverage, forbidden transcript keys, and re-import idempotency, prints aggregate counts only, and deletes the temporary databases.
- Declarative importer plugins support simple JSONL formats through a versioned JSON manifest with bounded scalar field mappings. Plugins contain no executable code, cannot map sensitive fields or reserved provenance attributes, and are loaded only from a manifest path explicitly supplied to the local CLI. Transformed events use plugin-scoped IDs and pass through the same canonical validation and redaction as built-in importers. Stateful or multi-record formats still require a built-in importer.

## CLI Example

```bash
agenttrace-core import integrations/claude-code/sample.jsonl --format claude-code --db agenttrace.db
agenttrace-core inspect claude-code:demo-repo:cc_demo_01 --db agenttrace.db

agenttrace-core plugins list
agenttrace-core plugins validate examples/plugins/generic-agent.plugin.json
agenttrace-core import examples/plugins/generic-agent.jsonl --plugin examples/plugins/generic-agent.plugin.json --db agenttrace.db
agenttrace-core inspect generic-agent:demo:t1 --db agenttrace.db
```
