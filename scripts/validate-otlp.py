#!/usr/bin/env python3
"""Generate a real OpenTelemetry trace and convert it for AgentTrace.

Creates parent, LLM, and failed-tool spans with the OpenTelemetry SDK,
captures the OTLP/HTTP protobuf export on a local port, decodes it to
OTLP JSON, and converts it with integrations/opentelemetry. Writes
otlp.json and agenttrace.jsonl to --out-dir and prints counts only.

Requires: pip install opentelemetry-sdk opentelemetry-exporter-otlp-proto-http
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


def load_mapper(root: Path):
    path = root / "integrations" / "opentelemetry" / "otlp_to_agenttrace.py"
    spec = importlib.util.spec_from_file_location("otlp_to_agenttrace", path)
    if spec is None or spec.loader is None:
        raise SystemExit(f"cannot load OTLP mapper: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out-dir", required=True, type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    mapper = load_mapper(root)

    try:
        from google.protobuf.json_format import MessageToDict
        from opentelemetry import trace
        from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
        from opentelemetry.proto.collector.trace.v1.trace_service_pb2 import (
            ExportTraceServiceRequest,
        )
        from opentelemetry.sdk.resources import Resource
        from opentelemetry.sdk.trace import TracerProvider
        from opentelemetry.sdk.trace.export import BatchSpanProcessor
        from opentelemetry.trace import Status, StatusCode
    except ImportError as exc:
        print(f"missing OpenTelemetry dependency: {exc.name}", file=sys.stderr)
        print("install: pip install opentelemetry-sdk opentelemetry-exporter-otlp-proto-http", file=sys.stderr)
        return 2

    captured: list[bytes] = []

    class CaptureHandler(BaseHTTPRequestHandler):
        def do_POST(self) -> None:  # noqa: N802 - http.server API
            length = int(self.headers.get("Content-Length", "0"))
            captured.append(self.rfile.read(length))
            self.send_response(200)
            self.send_header("Content-Type", "application/x-protobuf")
            self.send_header("Content-Length", "0")
            self.end_headers()

        def log_message(self, format: str, *args: object) -> None:
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), CaptureHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        endpoint = f"http://127.0.0.1:{server.server_address[1]}/v1/traces"
        provider = TracerProvider(resource=Resource.create({"service.name": "agenttrace-p0"}))
        provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=endpoint, timeout=10)))
        trace.set_tracer_provider(provider)
        tracer = trace.get_tracer("agenttrace.p0")
        with tracer.start_as_current_span("agent.run") as parent:
            parent.set_attribute("agent.name", "p0-validation")
            with tracer.start_as_current_span("llm.call") as llm:
                llm.set_attribute("gen_ai.system", "openai")
                llm.set_attribute("gen_ai.request.model", "gpt-5")
                llm.set_attribute("gen_ai.usage.input_tokens", 120)
                llm.set_attribute("gen_ai.usage.output_tokens", 30)
                llm.set_attribute("gen_ai.prompt", "private prompt must be redacted")
            with tracer.start_as_current_span("tool.execute") as tool:
                tool.set_attribute("tool.name", "bash")
                tool.set_attribute("exit_code", 1)
                tool.set_attribute("api_key", "otel_secret_value")
                tool.set_status(Status(StatusCode.ERROR, "tool failed"))
        provider.force_flush()
        provider.shutdown()
    finally:
        server.shutdown()
        server.server_close()

    if not captured:
        print("no OTLP export captured", file=sys.stderr)
        return 1
    payload: dict = {"resourceSpans": []}
    span_names: list[str] = []
    for body in captured:
        request = ExportTraceServiceRequest()
        request.ParseFromString(body)
        decoded = MessageToDict(request)
        payload["resourceSpans"].extend(decoded.get("resourceSpans", []))
        for resource_span in decoded.get("resourceSpans", []):
            for scope_span in resource_span.get("scopeSpans", []):
                span_names.extend(span.get("name", "") for span in scope_span.get("spans", []))

    events = mapper.convert_otlp_payload(payload, project_id="p0-otel", session_id="p0-otel-session")
    args.out_dir.mkdir(parents=True, exist_ok=True)
    (args.out_dir / "otlp.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")
    (args.out_dir / "agenttrace.jsonl").write_text(
        "".join(json.dumps(event) + "\n" for event in events), encoding="utf-8"
    )
    summary = {
        "otlp_requests": len(captured),
        "spans": len(span_names),
        "span_names": sorted(span_names),
        "events": len(events),
        "error_events": sum(1 for event in events if event["event_type"] == "span.failed"),
        "input_tokens": sum(event.get("llm", {}).get("input_tokens", 0) for event in events),
        "output_tokens": sum(event.get("llm", {}).get("output_tokens", 0) for event in events),
    }
    print(json.dumps(summary, sort_keys=True))
    expected = {"agent.run", "llm.call", "tool.execute"}
    if set(span_names) != expected or len(events) != 3 or summary["error_events"] != 1:
        print("OTLP validation FAILED: unexpected spans or events", file=sys.stderr)
        return 1
    print("OTLP generation/conversion PASSED.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
