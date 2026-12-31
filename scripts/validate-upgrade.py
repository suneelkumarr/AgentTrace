#!/usr/bin/env python3
"""Check an AgentTrace database during upgrade validation.

Prints migration versions and row counts only, and asserts the expected
schema version and event count supplied by the caller.
"""
from __future__ import annotations

import argparse
import json
import sqlite3
import sys
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", required=True, type=Path)
    parser.add_argument("--expect-events", required=True, type=int)
    parser.add_argument("--expect-migrations", required=True)
    args = parser.parse_args()
    expected_migrations = [int(value) for value in args.expect_migrations.split(",") if value]
    con = sqlite3.connect(f"file:{args.db}?mode=ro", uri=True)
    try:
        migrations = [row[0] for row in con.execute("SELECT version FROM schema_migrations ORDER BY version")]
        counts = {
            table: con.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
            for table in ("projects", "sessions", "traces", "spans", "events")
        }
        event_ids = [row[0] for row in con.execute("SELECT id FROM events ORDER BY id")]
        indexes = [row[0] for row in con.execute("SELECT name FROM sqlite_master WHERE type = 'index'")]
    finally:
        con.close()
    summary = {
        "migrations": migrations,
        "counts": counts,
        "event_ids": event_ids,
        "live_stream_index": "idx_events_ingested_at" in indexes,
    }
    print(json.dumps(summary, sort_keys=True))
    assert migrations == expected_migrations, summary
    assert counts["events"] == args.expect_events, summary
    if expected_migrations and expected_migrations[-1] >= 4:
        assert summary["live_stream_index"], summary
    return 0


if __name__ == "__main__":
    sys.exit(main())
