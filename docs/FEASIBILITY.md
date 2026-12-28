# Week 1 Feasibility Report — Blood Core & SQLite

## Summary

Blood `0.0.25` was evaluated in WSL2 `Ubuntu-24.04` against AgentTrace's Week 1 core requirements: JSON parsing, schema validation, trace correlation, concurrent processing, SQLite persistence, and local HTTP serving.

**Verdict:** **Feasible — Proceed with Blood `0.0.25` for `agenttrace-core`.**

## Verified Capabilities

| Area | Package / API | Status | Notes |
|---|---|---|---|
| **JSON parsing** | `std.json` (`@derive(std.Json)`) | Verified | Rejects malformed JSON and wrong field types with `std.json.Bad` |
| **Concurrency** | `std.tasks` (`PoolTasks`, `par_map`, `scope`, `fork`), `std.sync` (`Channel`, `CancelSource`) | Verified | Structured concurrency + `PoolTasks` parallel workers work natively |
| **SQLite storage** | `bsqlite 0.1.0` (`--caps Clock,Fs,Stdio`) | Verified | Pure-Blood SQLite 3 with parameterized SQL (`exec_params`, `query_params`) and `transaction` rollback |
| **HTTP server** | `http` (`http.App`, `http.serve`) | Verified | Localhost-bound HTTP/1.1 & HTTP/2 routing with typed JSON request/response |
| **Property testing** | `test "..." (seed: u64, mut t: std.Tape)` | Verified | Runs in Blood VM (`blood test`); refused under `--release` |

## Concurrency & Ordering Semantics

- **Concurrent ingestion:** Parallel producers parse/validate events concurrently using `std.tasks.PoolTasks` and bounded channels/scopes before transactional SQLite writes.
- **Deduplication:** `event_id` is the primary key in SQLite (`INSERT OR IGNORE`) and deduplicated in memory via `dedup_events` (first-seen wins).
- **Out-of-order & equal timestamps:** Events with identical timestamps preserve deterministic `ORDER BY timestamp ASC` SQLite retrieval; child spans arriving before parent spans are preserved without dropping and flagged via `find_orphan_span_ids`.

## Baseline Benchmark

Measured on WSL2 `Linux 6.18.58.1-microsoft-standard-WSL2 x86_64` (24 vCPUs, 15 GiB RAM, `blood 0.0.25 --release`) via [`benchmarks/ingestion/run_benchmark.sh`](../benchmarks/ingestion/run_benchmark.sh):
- **10,000 synthetic JSONL events:** `557 ms` (**17,953 events/sec**).

## Documented Limitations & Mitigations

- **Windows native builds:** Experimental in Blood `0.x`; mitigated by developing and running `agenttrace-core` in WSL2 `Ubuntu-24.04`.
- **Linear resource cleanup:** `bsqlite.Database` and `TempDir` are linear types; every `?` early-return path must consume them (`defer`/`errdefer`).
- **Pre-alpha crypto/TLS:** `std.crypto`, `tls`, and `http.tls` are unaudited and excluded from AgentTrace `v0.1.0`.
- **VM-only property tests:** `std.Tape` property tests require `blood test` (default VM/native hybrid), not `blood test --release`.
