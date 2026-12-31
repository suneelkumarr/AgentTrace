#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BIN="${1:-/tmp/agenttrace-core}"
DB="${2:-demo.db}"

if [ ! -x "$BIN" ]; then
  echo "error: AgentTrace core binary is not executable: $BIN" >&2
  echo "Build it first:" >&2
  echo "  cd crates/agenttrace-core" >&2
  echo "  blood pkg fetch" >&2
  echo "  blood build agenttrace_core.main --release -o /tmp/agenttrace-core" >&2
  exit 1
fi

echo "Seeding AgentTrace demo database: $DB"
"$BIN" import "$ROOT_DIR/examples/demo/demo-events.jsonl" --format canonical --db "$DB"
"$BIN" import "$ROOT_DIR/integrations/claude-code/sample.jsonl" --format claude-code --db "$DB"
"$BIN" import "$ROOT_DIR/integrations/codex/sample.jsonl" --format codex --db "$DB"
"$BIN" import "$ROOT_DIR/integrations/opencode/sample-export.json" --format opencode --db "$DB"

echo
echo "Demo overview:"
"$BIN" overview --db "$DB"
echo
echo "Start the core:"
echo "  $BIN serve --db $DB --port 8080"
echo "Then start the dashboard with: cd apps/dashboard && npm install && npm run dev"
