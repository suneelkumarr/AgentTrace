"""Synthetic multi-agent (planner + coder) session example."""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "sdks" / "python"))

from agenttrace import AgentTraceClient, create_event


def build_multi_agent_session() -> list[dict]:
    return [
        create_event(
            project_id="example-multi",
            session_id="sess_multi_01",
            trace_id="trace_multi_01",
            span_id="sp_planner",
            event_type="agent.started",
            attributes={"agent_role": "planner"},
        ),
        create_event(
            project_id="example-multi",
            session_id="sess_multi_01",
            trace_id="trace_multi_01",
            span_id="sp_coder",
            parent_span_id="sp_planner",
            event_type="agent.started",
            attributes={"agent_role": "coder"},
        ),
        create_event(
            project_id="example-multi",
            session_id="sess_multi_01",
            trace_id="trace_multi_01",
            span_id="sp_edit",
            parent_span_id="sp_coder",
            event_type="file.modified",
            attributes={"file_path": "app.py", "duration_ms": "95"},
        ),
    ]


if __name__ == "__main__":
    events = build_multi_agent_session()
    if "--jsonl" in sys.argv:
        for ev in events:
            print(json.dumps(ev))
    else:
        print(json.dumps(AgentTraceClient().emit_jsonl(events)))
