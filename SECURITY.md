# Security Policy

## Security & Privacy Guarantees (v0.1.0)

AgentTrace is designed as a **local-first** forensic debugger:

- **Localhost binding by default:** `agenttrace-core serve` binds to `127.0.0.1` (default port `8080`), and the Vite dashboard dev server binds to `127.0.0.1:5173`.
- **Pre-persistence secret redaction:** `normalize_and_redact` scrubs likely secrets (`api_key`, `token`, `secret`, `password`, `auth`, `cookie`, `credential`, `env` keys, and `sk-`, `ghp_`, `gho_`, `Bearer `, `AKIA`, `-----BEGIN ` values) before writing to SQLite.
- **Parameterized SQL:** All SQLite queries in `crates/agenttrace-core` use `bsqlite` parameter bindings (`exec_params`, `query_params`).
- **Bounded ingestion:** JSONL ingestion enforces a configurable `max_lines` limit, and list queries clamp `limit` to `1..=500`.
- **Blood pre-alpha notice:** Blood's `std.crypto`, `tls`, and `http.tls` modules are unaudited/pre-alpha and are **not** used in AgentTrace `v0.1.0`.

## Reporting a Vulnerability

If you discover a security vulnerability in AgentTrace, please report it responsibly by contacting the maintainers privately rather than opening a public issue.
