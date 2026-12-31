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


def _is_error_status(status_code: Any) -> bool:
    return status_code == 2 or str(status_code).strip().upper() in {
        "2",
        "ERROR",
        "STATUS_CODE_ERROR",
    }


def _is_sensitive_attr_key(key: str) -> bool:
    normalized = key.strip().lower().replace("-", "_").replace(".", "_")
    if "_usage_" in normalized or normalized.endswith(("_tokens", "_token_count")):
        return False
    parts = set(normalized.replace(".", "_").split("_"))
    if parts & {
        "prompt",
        "prompts",
        "completion",
        "completions",
        "password",
        "secret",
        "authorization",
        "cookie",
    }:
        return True
    return (
        normalized in {"api_key", "access_token", "refresh_token"}
        or normalized.endswith(("_api_key", "_access_token", "_refresh_token"))
        or "input_messages" in normalized
        or "output_messages" in normalized
        or "system_instructions" in normalized
    )


def _extract_attr_map(raw_attrs: list[dict[str, Any]] | None) -> dict[str, str]:
    out: dict[str, str] = {"source": "opentelemetry", "source_format": "otlp-json-v1"}
    if not raw_attrs:
        return out
    for item in raw_attrs:
        key = str(item.get("key", "")).strip()
        if not key:
            continue
        if _is_sensitive_attr_key(key):
            out[key] = "[REDACTED]"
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
                is_error = _is_error_status(span.get("status", {}).get("code", 0))
                event_type = "span.failed" if is_error else "span.completed"

                attrs = _extract_attr_map(span.get("attributes"))
                if span.get("name"):
                    attrs["span_name"] = str(span["name"])
                start_ns = span.get("startTimeUnixNano")
                end_ns = span.get("endTimeUnixNano")
                operation: dict[str, Any] = {
                    "status": "error" if is_error else "success",
                }
                if start_ns is not None and end_ns is not None:
                    dur_ms = max(0, (int(end_ns) - int(start_ns)) // 1_000_000)
                    attrs["duration_ms"] = str(dur_ms)
                    operation["duration_ms"] = dur_ms
                llm: dict[str, Any] = {}
                provider = attrs.get("gen_ai.system") or attrs.get("llm.provider")
                model = attrs.get("gen_ai.response.model") or attrs.get("gen_ai.request.model") or attrs.get("llm.model_name")
                if provider:
                    llm["provider"] = provider
                    operation["provider"] = provider
                if model:
                    llm["model"] = model
                for canonical_key, aliases in (
                    ("input_tokens", ("gen_ai.usage.input_tokens", "gen_ai.usage.prompt_tokens", "prompt_tokens")),
                    ("output_tokens", ("gen_ai.usage.output_tokens", "gen_ai.usage.completion_tokens", "completion_tokens")),
                ):
                    for alias in aliases:
                        raw_value = attrs.get(alias)
                        if raw_value is not None and raw_value.isdigit():
                            llm[canonical_key] = int(raw_value)
                            break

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
                        "operation": operation,
                        **({"llm": llm} if llm else {}),
                        "attributes": attrs,
                    }
                )
    return events


if __name__ == "__main__":
    data = json.load(sys.stdin)
    for ev in convert_otlp_payload(data):
        print(json.dumps(ev))
