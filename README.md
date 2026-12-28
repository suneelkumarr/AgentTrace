# AgentTrace

**The local-first forensic debugger for AI coding agents.**

> *Understand every action your AI agents take — without sending private source code to a cloud service.*

AgentTrace captures, correlates, redacts, and replays coding-agent execution locally using a high-performance **Blood** core engine, **SQLite** storage, and a **React + TypeScript + Mantine UI** dashboard.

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
sudo apt-get update && sudo apt-get install -y clang lld curl sqlite3 libsqlite3-dev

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

Or run both services with Docker:
```bash
docker compose -f docker/docker-compose.yml up --build
```

---

## Quick Start

### 1. Build & Verify Core (`crates/agenttrace-core`)
```bash
cd crates/agenttrace-core
blood check && blood lint && blood test
blood build agenttrace_core.main --release -o /tmp/agenttrace-core
```

### 2. Import a Sample Session & Inspect It
```bash
/tmp/agenttrace-core import ../../integrations/claude-code/sample.jsonl --format claude-code --db agenttrace.db
/tmp/agenttrace-core overview --db agenttrace.db
/tmp/agenttrace-core inspect claude-code:demo-repo:cc_demo_01 --db agenttrace.db
/tmp/agenttrace-core analyze cc_demo_01 --db agenttrace.db
```

### 3. Start the Local Server & Dashboard
```bash
# Terminal 1 (WSL2 Ubuntu):
/tmp/agenttrace-core serve --db agenttrace.db --port 8080

# Terminal 2 (Dashboard):
cd apps/dashboard && npm install && npm run dev
```

---

## Benchmark Results

Measured on **2026-12-28 at 05:09 UTC** on WSL2 `Linux 6.18.58.1-microsoft-standard-WSL2 x86_64` (24 vCPUs, 15 GiB RAM, `blood 0.0.25 --release`) on the Priority 2 release-candidate working tree based on commit `8916e6e` (uncommitted Priority 1 and Priority 2 changes included; benchmark scripts reported `working_tree=dirty`):

| Workload | Script | Result |
|---|---|---|
| 10,000 synthetic JSONL events (parse + validate + redact + SQLite v3 transaction) | [`run_benchmark.sh`](benchmarks/ingestion/run_benchmark.sh) | **1,206 ms** (**8,291 events/sec**) |
| 10,000 synthetic JSONL events (parse + validate `--dry-run`) | [`run_parse_bench.sh`](benchmarks/parsing/run_parse_bench.sh) | **59 ms** |
| 10,000-event import peak memory (RSS) | [`run_memory_bench.sh`](benchmarks/memory/run_memory_bench.sh) | **20,568 KB** (~20.1 MB) |

---

## Supported Integrations

- **Claude Code** (`--format claude-code` / `POST /v1/import/claude-code`)
- **Codex** (`--format codex` / `POST /v1/import/codex`)
- **OpenCode** (`--format opencode` / `POST /v1/import/opencode`)
- **Canonical JSONL** (`--format canonical` / `POST /v1/events/jsonl`)

See [Integrations Guide](docs/integrations/README.md).

---

## Roadmap & Contributing

- [Roadmap](ROADMAP.md) · [8-Week Engineering & SDLC Roadmap](docs/development/AGENTTRACE_8_WEEK_ROADMAP.md) · [8-Week Implementation Plan](docs/architecture/implementation-plan.md)
- [Contributing Guide](CONTRIBUTING.md) · [Engineering Constitution](AGENTS.md) · [Security Policy](SECURITY.md)
- **License:** [Apache-2.0](LICENSE)
