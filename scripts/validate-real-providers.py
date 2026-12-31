#!/usr/bin/env python3
"""Aggregate-only end-to-end validation against real local provider sessions.

Imports a median-sized Claude Code transcript, a median-sized Codex rollout,
and an OpenCode export into temporary databases, then prints counts and sums
only. It never prints prompts, commands, file paths, session IDs, model
names, outputs, or secrets, and it deletes the temporary databases.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
from collections import Counter
from pathlib import Path

FORBIDDEN_KEYS = {
    "prompt", "thinking", "text", "content", "output", "stdout", "stderr",
    "cwd", "directory", "lastPrompt", "customTitle", "summary", "patch",
    "tool_output", "reasoning",
}
TOOL_EVENT_TYPES = {
    "command.executed", "tool.completed", "tool.failed", "tool.started",
    "file.created", "file.modified", "file.deleted",
}


def median_file(root: Path) -> Path:
    files = []
    for path in root.rglob("*.jsonl"):
        try:
            size = path.stat().st_size
        except OSError:
            continue
        if size > 0:
            files.append((size, str(path), path))
    if not files:
        raise SystemExit(f"no session files found under {root.name}")
    files.sort(key=lambda item: (item[0], item[1]))
    return files[len(files) // 2][2]


def run_import(binary: Path, source: Path, fmt: str, db: Path, dry_run: bool = False) -> dict:
    cmd = [str(binary), "import", str(source), "--format", fmt, "--db", str(db)]
    if dry_run:
        cmd.append("--dry-run")
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    output = (proc.stdout + proc.stderr).replace(str(source), "<session-file>")
    if proc.returncode != 0:
        raise SystemExit(f"{fmt} import failed ({proc.returncode}): {output.strip()[:500]}")
    return {key: int(value) for key, value in re.findall(r"(imported|valid|traces)=(\d+)", output)}


def int_attr(attrs: dict, key: str) -> int:
    try:
        return int(attrs.get(key, "0"))
    except (TypeError, ValueError):
        return 0


def aggregate(db: Path) -> dict:
    con = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
    try:
        rows = con.execute(
            "SELECT session_id, project_id, trace_id, event_type, attributes_json FROM events"
        ).fetchall()
    finally:
        con.close()
    event_types, statuses, source_formats = Counter(), Counter(), Counter()
    sessions, projects, traces, models, providers = set(), set(), set(), set(), set()
    input_tokens = output_tokens = 0
    duration_count = duration_total = duration_max = 0
    redacted = forbidden = commands = file_paths = 0
    for session_id, project_id, trace_id, event_type, raw_attrs in rows:
        sessions.add(session_id)
        projects.add(project_id)
        traces.add(trace_id)
        event_types[event_type] += 1
        try:
            attrs = json.loads(raw_attrs or "{}")
        except json.JSONDecodeError:
            attrs = {}
        if not isinstance(attrs, dict):
            attrs = {}
        attrs = {str(key): str(value) for key, value in attrs.items()}
        statuses[attrs.get("operation_status", "<absent>")] += 1
        source_formats[attrs.get("source_format", "<absent>")] += 1
        if attrs.get("model"):
            models.add(attrs["model"])
        if attrs.get("provider"):
            providers.add(attrs["provider"])
        input_tokens += int_attr(attrs, "input_tokens")
        output_tokens += int_attr(attrs, "output_tokens")
        duration = int_attr(attrs, "duration_ms")
        if duration > 0:
            duration_count += 1
            duration_total += duration
            duration_max = max(duration_max, duration)
        redacted += sum(1 for value in attrs.values() if "[REDACTED]" in value)
        forbidden += sum(1 for key in attrs if key in FORBIDDEN_KEYS)
        commands += 1 if attrs.get("command") else 0
        file_paths += 1 if attrs.get("file_path") else 0
    return {
        "events": len(rows),
        "sessions": len(sessions),
        "projects": len(projects),
        "traces": len(traces),
        "event_types": dict(sorted(event_types.items())),
        "operation_statuses": dict(sorted(statuses.items())),
        "source_formats": dict(sorted(source_formats.items())),
        "distinct_models": len(models),
        "distinct_providers": len(providers),
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "durations_present": duration_count,
        "duration_total_ms": duration_total,
        "duration_max_ms": duration_max,
        "redacted_values": redacted,
        "forbidden_keys": forbidden,
        "commands_present": commands,
        "file_paths_present": file_paths,
    }


def validate(binary: Path, label: str, source: Path, fmt: str, work: Path) -> list:
    db = work / f"{label}.db"
    dry = run_import(binary, source, fmt, db, dry_run=True)
    first = run_import(binary, source, fmt, db)
    before = aggregate(db)
    second = run_import(binary, source, fmt, db)
    after = aggregate(db)
    summary = {
        "provider": label,
        "dry_run_valid": dry.get("valid"),
        "first_imported": first.get("imported"),
        "second_imported": second.get("imported"),
        "idempotent_total": before["events"] == after["events"],
        **after,
    }
    print(json.dumps(summary, sort_keys=True))
    problems = []
    if after["events"] <= 0:
        problems.append(f"{label}: no events imported")
    if after["event_types"].get("llm.response", 0) <= 0:
        problems.append(f"{label}: no llm.response events")
    if sum(after["event_types"].get(kind, 0) for kind in TOOL_EVENT_TYPES) <= 0:
        problems.append(f"{label}: no tool/command/file events")
    if after["input_tokens"] + after["output_tokens"] <= 0:
        problems.append(f"{label}: no token usage captured")
    if after["forbidden_keys"] != 0:
        problems.append(f"{label}: forbidden transcript keys persisted")
    if before["events"] != after["events"]:
        problems.append(f"{label}: re-import changed event total")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--binary", required=True, type=Path)
    parser.add_argument("--provider-home", required=True, type=Path)
    parser.add_argument("--opencode-export", type=Path)
    args = parser.parse_args()
    work = Path(tempfile.mkdtemp(prefix="agenttrace-p0-"))
    problems = []
    try:
        claude = median_file(args.provider_home / ".claude" / "projects")
        codex = median_file(args.provider_home / ".codex" / "sessions")
        problems += validate(args.binary, "claude-code", claude, "claude-code", work)
        problems += validate(args.binary, "codex", codex, "codex", work)
        if args.opencode_export:
            problems += validate(args.binary, "opencode", args.opencode_export, "opencode", work)
    finally:
        shutil.rmtree(work, ignore_errors=True)
    if problems:
        print("P0 provider validation FAILED: " + "; ".join(problems))
        return 1
    print("P0 provider validation PASSED (aggregate counts only; temporary databases deleted).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
