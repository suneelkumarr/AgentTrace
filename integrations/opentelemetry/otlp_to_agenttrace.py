"""Convert OTLP JSON ExportTraceServiceRequest spans into AgentTrace v1 JSONL events."""
from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from typing import Any


def _ns_to_utc_rfc3339(ns_value: str | int | None) -> str:
    if ns_value is None:
        return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    ns = int(ns_value)
    sec = ns / 1_000_000_000
    return datetime.fromtimestamp(sec, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _extract_attr_map(raw_attrs: list[dict[str, Any]] | None) -> dict[str, str]:
    out: dict[str, str] = {"source": "opentelemetry", "source_format": "otlp-json-v1"}
    if not raw_attrs:
        return out
    for item in raw_attrs:
        key = str(item.get("key", "")).strip()
        if not key:
            continue
        val_obj = item.get("value", {})
        if "stringValue" in val_obj:
            out[key] = str(val_obj["stringValue"])
        elif "intValue" in val_obj:
            out[key] = str(val_obj["intValue"])
        elif "boolValue" in val_obj:
            out[key] = str(val_obj["boolValue"]).lower()
    return out


def convert_otlp_payload(
    payload: dict[str, Any],
    *,
    project_id: str = "otel-local",
    session_id: str = "otel-session",
) -> list[dict[str, Any]]:
    events: list[dict[str, Any]] = []
    for res_span in payload.get("resourceSpans", []):
        for scope_span in res_span.get("scopeSpans", []):
            for span in scope_span.get("spans", []):
                trace_id = str(span.get("traceId", "")).strip()
                span_id = str(span.get("spanId", "")).strip()
                if not trace_id or not span_id:
                    raise ValueError("OTLP span missing required traceId or spanId")
                parent = span.get("parentSpanId") or None
                status_code = span.get("status", {}).get("code", 0)
                event_type = "span.failed" if status_code == 2 else "span.completed"

                attrs = _extract_attr_map(span.get("attributes"))
                if span.get("name"):
                    attrs["span_name"] = str(span["name"])
                start_ns = span.get("startTimeUnixNano")
                end_ns = span.get("endTimeUnixNano")
                if start_ns is not None and end_ns is not None:
                    dur_ms = max(0, (int(end_ns) - int(start_ns)) // 1_000_000)
                    attrs["duration_ms"] = str(dur_ms)

                events.append(
                    {
                        "schema_version": "1.0",
                        "event_id": f"otlp_{trace_id}_{span_id}",
                        "project_id": project_id,
                        "session_id": session_id,
                        "trace_id": trace_id,
                        "span_id": span_id,
                        "parent_span_id": parent,
                        "event_type": event_type,
                        "timestamp": _ns_to_utc_rfc3339(start_ns),
                        "attributes": attrs,
                    }
                )
    return events


if __name__ == "__main__":
    data = json.load(sys.stdin)
    for ev in convert_otlp_payload(data):
        print(json.dumps(ev))
