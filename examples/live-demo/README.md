# Live Integration Demo

This demo shows the complete AgentTrace flow with real ingestion, not static dashboard data:

```text
checkout API ─┐
payments     ─┼─> Python / Node SDK ─> agenttrace-core ─> SQLite ─> dashboard Live stream
coding agent ─┘        POST /v1/events       validate + redact       merged logs + traces
```

Three producers (`live-checkout`, `live-payments`, and `live-agent`) emit events one at a time. The dashboard **Live** page polls `GET /v1/events` every two seconds and merges every project into one newest-first stream. Overview, Projects, Sessions, Traces, Errors, and Trace Detail also refresh in the background as new events arrive.

![AgentTrace Live stream merging checkout, payments, coding-agent, and Node API events](../../docs/assets/dashboard-live.png)

*Live stream after running both demo producers: 31 events from four projects, merged newest-first with errors, durations, exit codes, and redacted attributes visible.*

## Quick start

### 1. Build and start the core

In WSL2 Ubuntu:

```bash
cd /mnt/d/AgentTrace/crates/agenttrace-core
blood pkg fetch
blood build agenttrace_core.main --release -o /tmp/agenttrace-core
/tmp/agenttrace-core serve --db /tmp/agenttrace-live-demo.db --port 8080
```

On Linux or macOS, use the same build command from the repository root and start the resulting binary with a database path of your choice. The core binds to `127.0.0.1` by default.

### 2. Start the dashboard

In another terminal:

```powershell
cd D:\AgentTrace\apps\dashboard
npm install
npm run dev
```

Open <http://127.0.0.1:5173> and select **Live** in the left navigation.

### 3. Run the live producers

In a third terminal:

```powershell
cd D:\AgentTrace
python examples\live-demo\demo_app.py --interval 0.8
```

You should see checkout, payments, and coding-agent events appear together. New rows are highlighted. Try:

- filtering by project (`live-checkout`, `live-payments`, `live-agent`)
- filtering by **Errors**, **LLM**, **Tools**, **Files**, **Commands**, or **Lifecycle**
- searching for `gateway`, `checkout`, or `guard.ts`
- pausing and resuming the stream
- selecting **Inspect trace** to open the span waterfall for that event's trace
- checking the deploy-check event: `DEMO_ONLY_NOT_A_SECRET` is stored as `[REDACTED]`

Run more cycles without restarting anything:

```powershell
python examples\live-demo\demo_app.py --interval 0.35 --cycles 3
```

Each cycle uses fresh session and trace IDs. Reusing `--run-id` intentionally reuses event IDs, so duplicate delivery is idempotent and the core reports `accepted=0` for events it already has.

### 4. Add the Node service

With Live still open:

```powershell
node examples\live-demo\node-service.mjs
```

A fourth project, `live-node-api`, joins the same merged stream.

## Integrate your own project

### Identity model

Give every producer stable, meaningful IDs:

| Field | Meaning | Example |
|---|---|---|
| `project_id` | Application or workspace | `checkout-api` |
| `session_id` | One user/agent/job session | `checkout:session:1042` |
| `trace_id` | One end-to-end operation | `checkout:trace:1042` |
| `span_id` | One step inside the trace | `checkout:trace:1042:validate-cart` |
| `parent_span_id` | Parent step, or `null` for the root | `checkout:trace:1042:root` |
| `event_id` | Globally unique, idempotent event ID | `checkout:1042:evt_003` |

Use the same `span_id` for `tool.started` and its matching `tool.completed` or `tool.failed`. Child steps point to their parent span. That is what lets the dashboard rebuild the waterfall.

### Python

The SDK in [`sdks/python`](../../sdks/python) has no third-party dependencies. From this repository:

```python
import sys
sys.path.insert(0, "sdks/python")

from agenttrace import AgentTraceClient, AgentTraceError, create_event

client = AgentTraceClient("http://127.0.0.1:8080")

event = create_event(
    project_id="checkout-api",
    session_id="checkout:session:1042",
    trace_id="checkout:trace:1042",
    span_id="checkout:trace:1042:validate-cart",
    parent_span_id="checkout:trace:1042:root",
    event_type="tool.completed",
    attributes={
        "service": "checkout-api",
        "logger": "checkout-api",
        "level": "info",
        "message": "Cart validation passed",
        "tool_name": "ValidateCart",
        "duration_ms": "184",
    },
)

try:
    client.emit_event(event)
except AgentTraceError:
    pass  # Observability should not break the application; log locally if needed.
```

For a real service, create the client once and emit at operation boundaries: session start/end, LLM request/response, tool start/end, file changes, commands, and exceptions. If latency matters, put emission on a background queue and fail open when the local core is unavailable.

### Node.js

```js
import { AgentTraceClient, createEvent } from '../../sdks/node/src/index.mjs';

const client = new AgentTraceClient('http://127.0.0.1:8080');

await client.emitEvent(createEvent({
  projectId: 'node-api',
  sessionId: 'node:session:42',
  traceId: 'node:trace:42',
  spanId: 'node:trace:42:cache',
  parentSpanId: 'node:trace:42:root',
  eventType: 'tool.completed',
  attributes: {
    service: 'node-api',
    level: 'info',
    message: 'Profile cache hit',
    tool_name: 'Redis',
    duration_ms: '18',
  },
}));
```

See [`node-service.mjs`](node-service.mjs) for a runnable version.

### HTTP and JSONL

Any language can send canonical events directly:

```bash
curl -X POST http://127.0.0.1:8080/v1/events \
  -H 'Content-Type: application/json' \
  -d '{
    "schema_version": "1.0",
    "event_id": "checkout:1042:evt_003",
    "project_id": "checkout-api",
    "session_id": "checkout:session:1042",
    "trace_id": "checkout:trace:1042",
    "span_id": "checkout:trace:1042:validate-cart",
    "parent_span_id": "checkout:trace:1042:root",
    "event_type": "tool.completed",
    "timestamp": "2026-12-28T10:00:00Z",
    "attributes": {"service": "checkout-api", "level": "info", "message": "Cart validation passed"}
  }'
```

For batches, send one event per line to `POST /v1/events/jsonl`. Claude Code, Codex, and OpenCode transcripts can be imported through `POST /v1/import/{provider}`; see the [Integrations Guide](../../docs/integrations/README.md).

## Event and attribute conventions

Canonical event types include `session.started`, `session.completed`, `agent.started`, `agent.completed`, `llm.request`, `llm.response`, `tool.started`, `tool.completed`, `tool.failed`, `file.created`, `file.modified`, `file.deleted`, `command.executed`, `exception.raised`, and `annotation.created`.

Attributes are string-to-string values. The Live stream understands these conventions:

- `service`, `source`, `agent_name`, `tool_name`, `model`, `logger` — producer metadata
- `level` or `severity` — `info`, `warning`, or `error`
- `message` — the human-readable log line
- `error_message` — failure detail
- `command`, `file_path`, `task` — searchable operation detail
- `duration_ms`, `exit_code` — timing and command result

Likely secrets are redacted before persistence, including token/password/API-key attributes and common credential patterns inside commands. Redaction is a safety net, not a reason to send real secrets deliberately.

## Dry run

Inspect the exact canonical events without a running core:

```powershell
python examples\live-demo\demo_app.py --dry-run --run-id example
node examples\live-demo\node-service.mjs --dry-run
```

## Troubleshooting

- **Core not reachable:** confirm `GET http://127.0.0.1:8080/v1/health` returns `status: ok`, or pass `--endpoint` / set `AGENTTRACE_ENDPOINT`.
- **`401 unauthorized`:** the core was started with `AGENTTRACE_API_TOKEN` (required for `--host 0.0.0.0` and Docker). Export the same token for the producers and for `npm run dev` so the SDKs and the Vite proxy send it; loopback-only cores without a token need no configuration.
- **Dashboard shows old seeded data too:** that is expected; Live merges every project in the database. Use the project filter or search for `live-`.
- **Events report `accepted=0`:** those event IDs already exist. Use a new run or omit `--run-id`.
- **Nothing appears:** make sure the dashboard proxy points at the same core port. By default it proxies `/v1` to `http://127.0.0.1:8080`; set `AGENTTRACE_API_URL` before `npm run dev` to change it.
