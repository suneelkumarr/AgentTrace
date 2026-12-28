# Repository Structure

AgentTrace is organized as a **monorepo** so the Blood core engine, language SDKs, frontend dashboard, integrations, benchmarks, and documentation stay together.

```text
agenttrace/
│
├── apps/
│   ├── dashboard/          # React + TypeScript + Mantine UI web dashboard
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── layouts/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   └── types/
│   │   └── package.json
│   │
│   └── cli/                # CLI application
│       ├── src/
│       └── package.json
│
├── crates/
│   └── agenttrace-core/    # Blood core engine
│       ├── src/
│       │   ├── main.blood
│       │   ├── ingestion/
│       │   ├── parser/
│       │   ├── normalization/
│       │   ├── correlation/
│       │   ├── analytics/
│       │   ├── anomaly/
│       │   ├── storage/
│       │   ├── query/
│       │   └── api/
│       └── tests/
│
├── sdks/                   # Lightweight instrumentation SDKs
│   ├── python/
│   └── node/
│
├── integrations/           # Coding-agent and telemetry integrations
│   ├── claude-code/
│   ├── codex/
│   ├── opencode/
│   └── opentelemetry/
│
├── packages/
│   └── event-schema/       # Shared event schema definitions
│
├── examples/               # Sample agent applications
│   ├── python-agent/
│   ├── node-agent/
│   └── multi-agent/
│
├── benchmarks/             # Ingestion, parsing, and memory benchmarks
│   ├── ingestion/
│   ├── parsing/
│   └── memory/
│
├── docs/                   # Architecture, API, integration, and contributor docs
│   ├── architecture/
│   ├── api/
│   ├── integrations/
│   └── contributing/
│
├── scripts/
├── docker/
├── .github/
│   └── workflows/
│
├── LICENSE
├── CONTRIBUTING.md
├── SECURITY.md
├── README.md
└── ROADMAP.md
```

> **Note on `crates/`:** `crates/` is only a directory name in this monorepo—it is not a claim that Blood uses Rust's Cargo conventions. `agenttrace-core` will follow the actual Blood project and module conventions discovered during setup.
