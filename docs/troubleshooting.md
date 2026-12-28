# Troubleshooting

## WSL2 & Blood Compiler

- **`WSL_E_DISTRO_NOT_FOUND`:** Install Ubuntu 24.04 on WSL2 via `wsl --install -d Ubuntu-24.04`.
- **`blood: command not found`:** Ensure `$HOME/.blood/bin` is on `PATH` (or symlink `/usr/local/bin/blood`).
- **`blood test --release` refuses `property_correlation_deterministic_and_idempotent`:** Tape property tests require the Blood VM. Run `blood test` without `--release` to run all tests (VM + native).

## HTTP API & Dashboard

- **Dashboard shows "Backend offline":** Ensure `agenttrace-core serve --db agenttrace.db --port 8080` is running in WSL2 and reachable at `http://127.0.0.1:8080/v1/health`.
- **SQLite schema mismatch on an old dev DB:** Run `agenttrace-core init --db <path>` or remove the pre-v0.1.0 local test DB.
