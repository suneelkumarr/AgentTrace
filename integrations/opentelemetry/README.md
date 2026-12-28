# OpenTelemetry Integration

Converts OTLP JSON `ExportTraceServiceRequest` payloads into canonical AgentTrace `v1` JSONL events:

```bash
python3 otlp_to_agenttrace.py < otlp_trace.json > agenttrace.jsonl
agenttrace-core import agenttrace.jsonl --db agenttrace.db
```
