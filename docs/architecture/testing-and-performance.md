# Testing & Performance Strategy

To validate that Blood provides measurable performance and correctness benefits for `agenttrace-core`, AgentTrace defines explicit engineering targets and a multi-layered verification strategy.

## Performance Benchmarks

> **Note:** These are initial engineering targets, not measured Blood performance. All benchmarks will be executed and reported on a documented machine and workload under [`benchmarks/`](../../benchmarks/).

| Benchmark | Initial Target |
|---|---|
| Event ingestion | 10,000 events/sec |
| Trace lookup | Under 100 ms |
| Dashboard initial load | Under 2 seconds |
| Memory usage | Under 250 MB for a defined test workload |
| Duplicate event handling | Idempotent |
| Data integrity | Zero lost acknowledged events |

## Testing Layers

- **Unit tests:** Parsing, validation, and normalization.
- **Property tests:** Event ordering, correlation, and aggregation.
- **Model checking:** Bounded concurrent ingestion and session state transitions.
- **Integration tests:** HTTP API, SQLite storage, and CLI.
- **End-to-end tests:** Full flow from agent session to web dashboard.
- **Load tests:** Concurrent ingestion and query workloads.

### Key Concurrency Invariant

- **Session completion monotonicity:** No matter how concurrent events arrive, a completed session must not silently become active again.
