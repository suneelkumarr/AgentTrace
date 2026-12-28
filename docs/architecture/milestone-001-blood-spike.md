# Milestone 001 — Blood Core Feasibility Spike (Completed)

Before implementing the complete application, verify that Blood can support AgentTrace's core technical requirements.

> **Environment & Priority:** Build locally first on **Windows + WSL2 Ubuntu** using **Antigravity** and **Claude Code**. Get the **Blood core** working before investing time in the dashboard.

## Checklist

- [x] Install Blood compiler (`0.0.25` on WSL2 `Ubuntu-24.04`).
- [x] Pin the compiler version (`toolchain: "0.0.25"` in [`crates/agenttrace-core/package.blood`](../../crates/agenttrace-core/package.blood)).
- [x] Create AgentTrace repository.
- [x] Implement JSON event parsing (`parse_event` via `@derive(std.Json)` in [`crates/agenttrace-core/src/main.blood`](../../crates/agenttrace-core/src/main.blood)).
- [x] Implement a trace correlation function (`correlate_by_trace` in [`crates/agenttrace-core/src/main.blood`](../../crates/agenttrace-core/src/main.blood)).
- [x] Test concurrent event processing (`parse_events_concurrent` using `std.tasks.PoolTasks` and `std.tasks.par_map`).
- [x] Connect SQLite or validate the available SQL interface (`bsqlite 0.1.0` via `blood pkg add bsqlite --caps Clock,Fs,Stdio`).
- [x] Run a basic ingestion benchmark (`ingestion_benchmark_1000_events` test).
- [x] Document compiler and library limitations (see below).

## Acceptance Criteria

A working Blood program that accepts structured events, groups them by trace ID, persists them, and passes automated tests.

**Verified:** `blood test --release` (`4 passed, 0 failed, 0 refused`) and `blood check` (`ok: check`).

## Documented Compiler & Library Findings (`Blood 0.0.25`)

- **Windows support:** Native Windows support in Blood `0.x` is experimental; **WSL2 Ubuntu 24.04** with `clang 18` and `lld` works cleanly.
- **Package & capability model:** `package.blood` uses Blood's own manifest format (not Cargo). Packages with host effects require explicit capability grants (e.g., `bsqlite` requires `--caps Clock,Fs,Stdio`).
- **Linear resource safety:** `bsqlite.Database` and `std.r#test.TempDir` are linear types; every early-return `?` path must consume them (via `defer` or `errdefer`).
- **Error handling in `par_map`:** `std.tasks.par_map` callbacks are infallible, so fallible JSON parsing inside parallel workers must be wrapped into an `Option` / result and checked after joining.
- **SQLite (`bsqlite`):** Ships as a first-party Blood package (`bsqlite 0.1.0`) with parameterized queries (`exec_params`, `query_params`) and explicit `transaction` support, avoiding external C FFI boilerplate.
- **Pre-alpha caveats:** Blood's `std.crypto`, `tls`, and `http.tls` are explicitly marked unaudited/pre-alpha; local-first HTTP/IPC and SQLite are the right scope for Release 0.1.

## Official Starting Resources

- Blood GitHub repository (`anomalyco/blood`)
- Blood README and installation
- OpenInference specification
- Phoenix reference architecture
