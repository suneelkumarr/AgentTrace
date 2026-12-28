#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CORE_DIR="$ROOT_DIR/crates/agenttrace-core"
BIN="/tmp/agenttrace-core-bench"
JSONL="/tmp/agenttrace_bench_10k.jsonl"
DB="/tmp/agenttrace_bench_10k.db"

cleanup() {
  rm -f "$BIN" "$JSONL" "$DB" "$DB-wal" "$DB-shm"
}
trap cleanup EXIT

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

echo "=== Building release binary ==="
cd "$CORE_DIR"
blood build agenttrace_core.main --release -o "$BIN"

echo "=== Generating 10,000 synthetic JSONL events ==="
python3 - << 'PY' > "$JSONL"
for i in range(10000):
    tid = f"trace_{i % 100}"
    print(f'{{"event_id":"bench_{i}","project_id":"bench","session_id":"s_bench","trace_id":"{tid}","span_id":"sp_{i}","parent_span_id":null,"event_type":"tool.completed","timestamp":"2026-12-27T10:00:00Z","attributes":{{"command":"npm test"}}}}')
PY

echo "=== Running CLI import benchmark (10,000 events) ==="
START_NS=$(date +%s%N)
"$BIN" import "$JSONL" --db "$DB"
END_NS=$(date +%s%N)
ELAPSED_MS=$(( (END_NS - START_NS) / 1000000 ))
if [ "$ELAPSED_MS" -gt 0 ]; then
  RATE=$(( 10000 * 1000 / ELAPSED_MS ))
else
  RATE=0
fi
echo "elapsed_ms=${ELAPSED_MS} throughput_events_per_sec=${RATE}"
