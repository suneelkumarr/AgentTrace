from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from typing import Any


class AgentTraceError(RuntimeError):
    """Raised when the local AgentTrace server returns an error or is unreachable."""


def utc_now_rfc3339() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def create_event(
    *,
    project_id: str,
    session_id: str,
    trace_id: str,
    event_type: str,
    span_id: str | None = None,
    parent_span_id: str | None = None,
    event_id: str | None = None,
    timestamp: str | None = None,
    attributes: dict[str, str] | None = None,
    agent: dict[str, Any] | None = None,
    llm: dict[str, Any] | None = None,
    tool: dict[str, Any] | None = None,
    operation: dict[str, Any] | None = None,
) -> dict[str, Any]:
    event: dict[str, Any] = {
        "schema_version": "1.0",
        "event_id": event_id or f"evt_{uuid.uuid4().hex[:12]}",
        "project_id": project_id,
        "session_id": session_id,
        "trace_id": trace_id,
        "span_id": span_id or f"sp_{uuid.uuid4().hex[:12]}",
        "parent_span_id": parent_span_id,
        "event_type": event_type,
        "timestamp": timestamp or utc_now_rfc3339(),
        "attributes": attributes,
    }
    if agent is not None:
        event["agent"] = agent
    if llm is not None:
        event["llm"] = llm
    if tool is not None:
        event["tool"] = tool
    if operation is not None:
        event["operation"] = operation
    return event


class AgentTraceClient:
    """Zero-dependency local-first HTTP client for agenttrace-core."""

    def __init__(
        self,
        endpoint: str = "http://127.0.0.1:8080",
        timeout_s: float = 5.0,
        api_token: str | None = None,
    ) -> None:
        self.endpoint = endpoint.rstrip("/")
        self.timeout_s = timeout_s
        self.api_token = api_token if api_token is not None else os.environ.get("AGENTTRACE_API_TOKEN")

    def _request(self, method: str, path: str, body: bytes | None = None, content_type: str = "application/json") -> dict[str, Any]:
        headers: dict[str, str] = {}
        if body is not None:
            headers["Content-Type"] = content_type
        if self.api_token:
            headers["Authorization"] = f"Bearer {self.api_token}"
        req = urllib.request.Request(
            f"{self.endpoint}{path}",
            data=body,
            method=method,
            headers=headers,
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout_s) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            raise AgentTraceError(f"HTTP {exc.code}: {detail}") from exc
        except urllib.error.URLError as exc:
            raise AgentTraceError(f"Connection failed: {exc.reason}") from exc

    def health(self) -> dict[str, Any]:
        return self._request("GET", "/v1/health")

    def emit_event(self, event: dict[str, Any]) -> dict[str, Any]:
        payload = json.dumps(event).encode("utf-8")
        return self._request("POST", "/v1/events", payload)

    def emit_jsonl(self, events: list[dict[str, Any]]) -> dict[str, Any]:
        lines = "\n".join(json.dumps(ev) for ev in events)
        return self._request("POST", "/v1/events/jsonl", lines.encode("utf-8"), content_type="text/plain")
