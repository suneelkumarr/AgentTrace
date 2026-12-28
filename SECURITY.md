# Security Policy

## Security & Privacy Guarantees (v0.2.0)

AgentTrace is designed as a **local-first** forensic debugger:

- **Localhost binding by default:** `agenttrace-core serve` binds to `127.0.0.1` (default port `8080`), and the Vite dashboard dev server binds to `127.0.0.1:5173`. Binding every interface requires the explicit `--host 0.0.0.0` option; the Docker image uses it inside the container while Compose publishes the core and dashboard only on host `127.0.0.1`.
- **Pre-persistence secret redaction:** `normalize_and_redact` scrubs likely secrets before writing to SQLite, including sensitive attribute keys (`api_key`, `token`, `secret`, `password`, `passwd`, `auth`, `cookie`, `credential`, `env`, `bearer`, `jwt`, `signature`, `private`) and values containing common token prefixes, authorization/cookie/API-key headers, nested JSON secret fields, prompt or tool payloads containing secret assignments, command-line secret arguments, URL credentials, JWTs, AWS access-key IDs, and private-key markers. Safe values such as token-bucket prompts, `token_count` fields, and `--token-count` arguments are retained.
- **Parameterized SQL:** All SQLite queries in `crates/agenttrace-core` use `bsqlite` parameter bindings (`exec_params`, `query_params`).
- **Bounded ingestion:** JSONL ingestion enforces a configurable `max_lines` limit, list queries clamp `limit` to `1..=500`, and oversized HTTP ingestion bodies are rejected with `413`.
- **HTTP ingestion boundary tests:** `scripts/test-http-boundary.sh` covers every ingestion route (`POST /v1/events`, `POST /v1/traces`, `POST /v1/events/jsonl`, and `POST /v1/import/{canonical,claude-code,codex,opencode}`) for valid ingestion, duplicate idempotency, malformed input, validation failures, invalid UTF-8, oversized bodies, and pre-persistence redaction.
- **Blood pre-alpha notice:** Blood's `std.crypto`, `tls`, and `http.tls` modules are unaudited/pre-alpha and are **not** used in AgentTrace `v0.2.0`.

## Reporting a Vulnerability

If you discover a security vulnerability in AgentTrace, please report it responsibly by contacting the maintainers privately rather than opening a public issue.
