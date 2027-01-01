# AgentTrace

**The local-first forensic debugger for AI coding agents.**

> *Understand every action your AI agents take — without sending private source code to a cloud service.*

AgentTrace captures, correlates, redacts, and replays coding-agent execution locally using a high-performance **Blood** core engine, **SQLite** storage, and a **React + TypeScript + Mantine UI** dashboard.

New here? Start with the [seeded demo](examples/demo/README.md) to see populated projects, sessions, traces, errors, and intelligence data without importing a real transcript, or run the [live integration demo](examples/live-demo/README.md) to watch multiple services merge into the dashboard's Live stream in real time. Developers should then read the [Developer Guide](docs/developer-guide.md).

## Dashboard Preview

![AgentTrace dashboard overview populated with seeded demo data](docs/assets/dashboard-overview.png)

*Seeded demo overview showing projects, sessions, traces, error traces, spans, and events stored locally in SQLite.*

---

## Architecture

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

See [Architecture Overview](docs/architecture/overview.md) and [Technical Architecture](docs/architecture/technical-architecture.md) for details.

---

## Installation (Windows + WSL2 Ubuntu 24.04)

```bash
# 1. Install toolchain prerequisites in WSL2 Ubuntu 24.04
sudo apt-get update && sudo apt-get install -y clang lld curl git sqlite3 libsqlite3-dev

# 2. Install Blood 0.0.25 (SHA-256 verified)
BLOOD_VERSION="0.0.25"
BLOOD_SHA256="0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84"
curl -fsSL "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/blood-${BLOOD_VERSION}-linux-x86_64.tar.gz" -o "/tmp/blood-${BLOOD_VERSION}.tar.gz"
echo "${BLOOD_SHA256}  /tmp/blood-${BLOOD_VERSION}.tar.gz" | sha256sum -c -
mkdir -p "$HOME/.local/blood" && tar -xzf "/tmp/blood-${BLOOD_VERSION}.tar.gz" -C "$HOME/.local/blood"
rm -f "/tmp/blood-${BLOOD_VERSION}.tar.gz"
export PATH="$HOME/.local/blood:$PATH"
blood --version
```

Or run both services with Docker. The core binds every interface inside its container, so Compose requires an API token; the dashboard proxy injects it server-side and the browser never receives it:
```bash
export AGENTTRACE_API_TOKEN="$(openssl rand -hex 32)"
docker compose -f docker/docker-compose.yml up --build
```

Keep that token secret. The Python and Node SDKs read the same `AGENTTRACE_API_TOKEN` environment variable when calling an authenticated core.

---

## Quick Start

### 1. Build & Verify Core (`crates/agenttrace-core`)
```bash
cd crates/agenttrace-core
blood pkg fetch
blood check && blood lint && blood test
blood build agenttrace_core.main --release -o /tmp/agenttrace-core
```

### 2. Seed the Demo Data & Inspect It
```bash
cd ../..
bash scripts/seed-demo.sh /tmp/agenttrace-core demo.db
/tmp/agenttrace-core inspect demo:web:trace_auth_fix --db demo.db
/tmp/agenttrace-core analyze demo:web:session_auth_fix --db demo.db
```

The seed script imports the synthetic canonical demo dataset plus the bundled Claude Code, Codex, and OpenCode samples. See [`examples/demo/README.md`](examples/demo/README.md) for details.

### 3. Start the Local Server & Dashboard
```bash
# Terminal 1 (WSL2 Ubuntu):
/tmp/agenttrace-core serve --db demo.db --port 8080

# Terminal 2 (Dashboard):
cd apps/dashboard && npm install && npm run dev
```

---

## Benchmark Results

Measured on **2026-12-28 at 05:42 UTC** on WSL2 `Linux 6.18.58.1-microsoft-standard-WSL2 x86_64` (24 vCPUs, 15 GiB RAM, `blood 0.0.25 --release`) from a clean clone of release-candidate commit `698098d` (benchmark scripts reported `working_tree=clean`):

| Workload | Script | Result |
|---|---|---|
| 10,000 synthetic JSONL events (parse + validate + redact + SQLite v3 transaction) | [`run_benchmark.sh`](benchmarks/ingestion/run_benchmark.sh) | **1,064 ms** (**9,398 events/sec**) |
| 10,000 synthetic JSONL events (parse + validate `--dry-run`) | [`run_parse_bench.sh`](benchmarks/parsing/run_parse_bench.sh) | **50 ms** |
| 10,000-event import peak memory (RSS) | [`run_memory_bench.sh`](benchmarks/memory/run_memory_bench.sh) | **20,492 KB** (~20.0 MB) |

Scale results measured on **2026-12-28 at 06:48 UTC** from a clean clone of commit `8967fe0` on the same WSL2 environment (Intel Core i7-13700HX, 24 vCPUs, approximately 15.5 GiB RAM, `blood 0.0.25 --release`; `working_tree=clean`):

| Events | CLI import | Peak import RSS | SQLite DB | Overview median/p95 | Trace detail median/p95 | Dashboard API median/p95 |
|---:|---:|---:|---:|---:|---:|---:|
| 100,000 | **11.445 s** (**8,737 events/sec**) | **318.5 MiB** | **69.8 MB** | **10.901/11.681 ms** | **0.560/0.665 ms** | **13.001/13.550 ms** |
| 1,000,000 | **130.470 s** (**7,665 events/sec**) | **337.3 MiB** | **716.6 MB** | **118.198/140.785 ms** | **0.568/0.660 ms** | **111.685/115.588 ms** |

Sequential HTTP JSONL ingestion of 100,000 events in 1,000-event batches measured **4,147 events/sec**. These are single-run synthetic-workload results, not competitor comparisons. See [`benchmarks/README.md`](benchmarks/README.md) for workload shape, detailed query latency, cold-start results, and interpretation limits.

---

## Supported Integrations

- **Claude Code** (`--format claude-code` / `POST /v1/import/claude-code`)
- **Codex** (`--format codex` / `POST /v1/import/codex`)
- **OpenCode** (`--format opencode` / `POST /v1/import/opencode`)
- **Canonical JSONL** (`--format canonical` / `POST /v1/events/jsonl`)

See [Integrations Guide](docs/integrations/README.md).

## Declarative Importer Plugins

Simple JSONL agent formats can be imported without modifying AgentTrace by supplying a versioned declarative manifest. Plugins contain field mappings only — no executable code — and cannot grant themselves network or filesystem access.

```bash
agenttrace-core plugins list
agenttrace-core plugins validate examples/plugins/generic-agent.plugin.json
agenttrace-core import examples/plugins/generic-agent.jsonl --plugin examples/plugins/generic-agent.plugin.json --db agenttrace.db
```

Manifests use `schema_version: "1.0"`, `kind: "importer"`, and `input_format: "jsonl"`. Mappings select scalar fields for the canonical event, session, trace, span, event type, and timestamp; optional attribute mappings and constants may add operational metadata. Sensitive source fields and attribute names are rejected, IDs are scoped by plugin and project, and every transformed event passes through canonical validation and secret redaction before persistence. External manifests are accepted only from an explicitly supplied local CLI path, not over HTTP or MCP. See the [generic-agent example](examples/plugins/README.md) and [ADR-003](docs/architecture/decisions/ADR-003-declarative-plugin-architecture.md).

## Debugging Reports

Export a privacy-preserving debugging report for any stored trace with `agenttrace-core report <trace_id> --db agenttrace.db` or `GET /v1/export/{id}/report`. Markdown is the default; use `--format html` in the CLI or `?format=html` over HTTP for a standalone HTML report. Reports render stored, redacted operational metadata only — prompts, reasoning, assistant text, tool outputs, and unrecognized attributes are excluded; missing durations are reported as `unavailable` rather than zero, and event/span tables are bounded. HTML reports escape stored values and contain no scripts or external assets.

## MCP Server

Query stored traces from an MCP client over local stdio with `agenttrace-core mcp --db agenttrace.db`. The server is read-only and local-first: it exposes `get_trace`, `list_traces`, `list_sessions`, `list_events`, `analyze_session`, `get_trace_report`, and `get_overview`, with bounded pagination and results over stored, redacted data only. The `get_trace_report` tool accepts `format: "markdown"` (the default) or `format: "html"`. It opens no network listener.

```json
{
  "mcpServers": {
    "agenttrace": {
      "command": "agenttrace-core",
      "args": ["mcp", "--db", "agenttrace.db"]
    }
  }
}
```

---

## Roadmap & Contributing

- [Developer Guide](docs/developer-guide.md) · [Design System](docs/design-system.md) · [Seeded Demo](examples/demo/README.md) · [Live Integration Demo](examples/live-demo/README.md) · [Architecture Overview](docs/architecture/overview.md)
- [Roadmap](ROADMAP.md) · [8-Week Engineering & SDLC Roadmap](docs/development/AGENTTRACE_8_WEEK_ROADMAP.md) · [8-Week Implementation Plan](docs/architecture/implementation-plan.md)
- [Contributing Guide](CONTRIBUTING.md) · [Engineering Constitution](AGENTS.md) · [Security Policy](SECURITY.md)
- **License:** [Apache-2.0](LICENSE)
