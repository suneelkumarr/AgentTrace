#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CORE_DIR="$ROOT_DIR/crates/agenttrace-core"
BIN="/tmp/agenttrace-core-http-boundary"
DB="/tmp/agenttrace_http_boundary.db"
PORT=18092

cleanup() {
  if [ -n "${SRV_PID:-}" ]; then
    kill "$SRV_PID" 2>/dev/null || true
  fi
  rm -f "$BIN" "$DB"
}
trap cleanup EXIT

cd "$CORE_DIR"
blood build agenttrace_core.main --release -o "$BIN"
"$BIN" serve --db "$DB" --port "$PORT" &
SRV_PID=$!
sleep 1

BASE="http://127.0.0.1:$PORT"

code_malformed=$(curl -sS -o /dev/null -w "%{http_code}" -X POST "$BASE/v1/events" -d '{bad')
[ "$code_malformed" = "400" ]

code_nested=$(python3 -c 'import sys; sys.stdout.write("{\"a\":" * 200 + "1" + "}" * 200)' | curl -sS -o /dev/null -w "%{http_code}" -X POST "$BASE/v1/events" --data-binary @-)
[ "$code_nested" = "400" ]

EV='{"event_id":"dup_b","project_id":"p1","session_id":"s_b","trace_id":"t_b","span_id":"sp1","parent_span_id":null,"event_type":"tool.completed","timestamp":"2026-12-27T10:05:00Z"}'
res1=$(curl -sS -X POST "$BASE/v1/events" -H "Content-Type: application/json" -d "$EV")
res2=$(curl -sS -X POST "$BASE/v1/events" -H "Content-Type: application/json" -d "$EV")
echo "$res1" | grep -q '"accepted":1'
echo "$res2" | grep -q '"accepted":0'

EV_EARLY='{"event_id":"early_b","project_id":"p1","session_id":"s_b","trace_id":"t_b","span_id":"sp1","parent_span_id":null,"event_type":"session.started","timestamp":"2026-12-27T10:00:00Z"}'
curl -sS -X POST "$BASE/v1/events" -H "Content-Type: application/json" -d "$EV_EARLY" | grep -q '"accepted":1'
curl -sS "$BASE/v1/sessions?q=s_b" | grep -q '"started_at":"2026-12-27T10:00:00Z"'

code_oversize=$(python3 -c 'import sys; sys.stdout.write("A" * 2000000)' | curl -sS -o /dev/null -w "%{http_code}" -X POST "$BASE/v1/events/jsonl" --data-binary @-)
[ "$code_oversize" = "413" ]

echo "HTTP boundary suite passed (malformed=400, deep_nested=400, dup=idempotent, ooo_min_start=ok, oversized=413)."
