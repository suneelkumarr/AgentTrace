#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR/crates/agenttrace-core"

cmd="${1:-check}"
shift || true

case "$cmd" in
  check)
    blood check
    blood lint
    blood test
    ;;
  serve)
    blood run -- serve "$@"
    ;;
  *)
    echo "Usage: $0 {check|serve [args...]}" >&2
    exit 2
    ;;
esac
