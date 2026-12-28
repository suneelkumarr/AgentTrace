#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CORE_DIR="$ROOT_DIR/crates/agenttrace-core"
BIN="/tmp/agenttrace-core-parse-bench"
JSONL="/tmp/agenttrace_parse_10k.jsonl"

trap 'rm -f "$BIN" "$JSONL"' EXIT

echo "=== Environment ==="
date -u +"date_utc=%Y-%m-%dT%H:%M:%SZ"
uname -a
blood --version
nproc
free -h | head -n 2
git -C "$ROOT_DIR" rev-parse --short HEAD || true
if [ -n "$(git -C "$ROOT_DIR" status --porcelain 2>/dev/null)" ]; then
  echo "working_tree=dirty"
else
  echo "working_tree=clean"
fi

cd "$CORE_DIR"
blood build agenttrace_core.main --release -o "$BIN"

python3 - << 'PY' > "$JSONL"
for i in range(10000):
    print(f'{{"event_id":"p_{i}","project_id":"bench","session_id":"s_p","trace_id":"t_{i % 50}","span_id":"sp_{i}","parent_span_id":null,"event_type":"tool.completed","timestamp":"2026-12-27T10:00:00Z"}}')
PY

START_NS=$(date +%s%N)
"$BIN" import "$JSONL" --dry-run
END_NS=$(date +%s%N)
ELAPSED_MS=$(( (END_NS - START_NS) / 1000000 ))
echo "parse_and_validate_10k_ms=${ELAPSED_MS}"
