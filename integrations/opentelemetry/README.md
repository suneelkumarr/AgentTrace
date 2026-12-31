# OpenTelemetry Integration

Converts OTLP JSON `ExportTraceServiceRequest` payloads into canonical AgentTrace `v1` JSONL events:

```bash
python3 otlp_to_agenttrace.py < otlp_trace.json > agenttrace.jsonl
agenttrace-core import agenttrace.jsonl --db agenttrace.db
```

The mapper accepts both numeric OTLP status codes and protobuf JSON enum names such as `STATUS_CODE_ERROR`. Prompt, completion, message-content, and credential attributes are replaced with `[REDACTED]` during conversion; token-count attributes are preserved.

To validate against a real OpenTelemetry SDK export, install the SDK and OTLP/HTTP exporter in a virtual environment and run:

```bash
pip install opentelemetry-sdk opentelemetry-exporter-otlp-proto-http
python3 scripts/validate-otlp.py --out-dir /tmp/agenttrace-otel
agenttrace-core import /tmp/agenttrace-otel/agenttrace.jsonl --db agenttrace.db
```

The validation script captures the OTLP/HTTP protobuf export locally, decodes it to OTLP JSON, converts it through this mapper, and checks span, error, and token counts.
