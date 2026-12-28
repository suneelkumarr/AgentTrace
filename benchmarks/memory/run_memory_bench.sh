#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CORE_DIR="$ROOT_DIR/crates/agenttrace-core"
BIN="/tmp/agenttrace-core-mem-bench"
JSONL="/tmp/agenttrace_mem_10k.jsonl"
DB="/tmp/agenttrace_mem_10k.db"

trap 'rm -f "$BIN" "$JSONL" "$DB"' EXIT

cd "$CORE_DIR"
blood build agenttrace_core.main --release -o "$BIN"

python3 - << 'PY' > "$JSONL"
for i in range(10000):
    print(f'{{"event_id":"m_{i}","project_id":"bench","session_id":"s_m","trace_id":"t_{i % 50}","span_id":"sp_{i}","parent_span_id":null,"event_type":"tool.completed","timestamp":"2026-12-27T10:00:00Z"}}')
PY

/usr/bin/time -v "$BIN" import "$JSONL" --db "$DB" 2>&1 | grep -E "Maximum resident set size|imported=" || "$BIN" import "$JSONL" --db "$DB"
