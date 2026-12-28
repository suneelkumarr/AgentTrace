"""Synthetic Python coding-agent session example."""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "sdks" / "python"))

from agenttrace import AgentTraceClient, create_event


def build_sample_session() -> list[dict]:
    return [
        create_event(
            project_id="example-python",
            session_id="sess_py_01",
            trace_id="trace_py_01",
            span_id="sp_root",
            event_type="session.started",
        ),
        create_event(
            project_id="example-python",
            session_id="sess_py_01",
            trace_id="trace_py_01",
            span_id="sp_cmd",
            parent_span_id="sp_root",
            event_type="command.executed",
            attributes={"command": "pytest -q", "duration_ms": "140"},
        ),
        create_event(
            project_id="example-python",
            session_id="sess_py_01",
            trace_id="trace_py_01",
            span_id="sp_end",
            parent_span_id="sp_root",
            event_type="session.completed",
        ),
    ]


if __name__ == "__main__":
    events = build_sample_session()
    if "--jsonl" in sys.argv:
        for ev in events:
            print(json.dumps(ev))
    else:
        client = AgentTraceClient()
        print(json.dumps(client.emit_jsonl(events)))
