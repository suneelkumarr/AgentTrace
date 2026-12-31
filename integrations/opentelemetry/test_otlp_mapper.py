import unittest

from otlp_to_agenttrace import convert_otlp_payload


class OtlpMapperTests(unittest.TestCase):
    def test_converts_otlp_spans_to_canonical_events(self) -> None:
        payload = {
            "resourceSpans": [
                {
                    "scopeSpans": [
                        {
                            "spans": [
                                {
                                    "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
                                    "spanId": "00f067aa0ba902b7",
                                    "name": "llm.call",
                                    "startTimeUnixNano": "1735293600000000000",
                                    "endTimeUnixNano": "1735293600150000000",
                                    "status": {"code": 1},
                                    "attributes": [
                                        {"key": "gen_ai.system", "value": {"stringValue": "anthropic"}},
                                {"key": "gen_ai.request.model", "value": {"stringValue": "model-1"}},
                                {"key": "gen_ai.usage.input_tokens", "value": {"intValue": "120"}},
                                {"key": "gen_ai.usage.output_tokens", "value": {"intValue": "30"}}
                                    ],
                                }
                            ]
                        }
                    ]
                }
            ]
        }
        events = convert_otlp_payload(payload, project_id="p_otel", session_id="s_otel")
        self.assertEqual(len(events), 1)
        self.assertEqual(events[0]["event_type"], "span.completed")
        self.assertEqual(events[0]["attributes"]["duration_ms"], "150")
        self.assertEqual(events[0]["attributes"]["source"], "opentelemetry")
        self.assertEqual(events[0]["operation"], {"status": "success", "duration_ms": 150, "provider": "anthropic"})
        self.assertEqual(
            events[0]["llm"],
            {"provider": "anthropic", "model": "model-1", "input_tokens": 120, "output_tokens": 30},
        )

    def test_converts_protobuf_json_error_status_enum(self) -> None:
        payload = {
            "resourceSpans": [
                {
                    "scopeSpans": [
                        {
                            "spans": [
                                {
                                    "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
                                    "spanId": "00f067aa0ba902b7",
                                    "parentSpanId": "00f067aa0ba902b6",
                                    "name": "tool.execute",
                                    "startTimeUnixNano": "1735293600000000000",
                                    "endTimeUnixNano": "1735293600100000000",
                                    "status": {"code": "STATUS_CODE_ERROR", "message": "tool failed"},
                                    "attributes": [
                                        {"key": "tool.name", "value": {"stringValue": "bash"}},
                                        {"key": "exit_code", "value": {"intValue": "1"}},
                                    ],
                                }
                            ]
                        }
                    ]
                }
            ]
        }
        events = convert_otlp_payload(payload)
        self.assertEqual(len(events), 1)
        self.assertEqual(events[0]["event_type"], "span.failed")
        self.assertEqual(events[0]["operation"]["status"], "error")
        self.assertEqual(events[0]["parent_span_id"], "00f067aa0ba902b6")

    def test_redacts_prompt_and_credential_attributes_but_keeps_token_counts(self) -> None:
        payload = {
            "resourceSpans": [
                {
                    "scopeSpans": [
                        {
                            "spans": [
                                {
                                    "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
                                    "spanId": "00f067aa0ba902b7",
                                    "name": "llm.call",
                                    "startTimeUnixNano": "1735293600000000000",
                                    "endTimeUnixNano": "1735293600100000000",
                                    "status": {"code": "STATUS_CODE_OK"},
                                    "attributes": [
                                        {"key": "gen_ai.prompt", "value": {"stringValue": "private prompt"}},
                                        {"key": "gen_ai.input.messages", "value": {"stringValue": "private messages"}},
                                        {"key": "api_key", "value": {"stringValue": "otel_secret_value"}},
                                        {"key": "gen_ai.usage.input_tokens", "value": {"intValue": "120"}},
                                    ],
                                }
                            ]
                        }
                    ]
                }
            ]
        }
        events = convert_otlp_payload(payload)
        self.assertEqual(len(events), 1)
        attrs = events[0]["attributes"]
        self.assertEqual(attrs["gen_ai.prompt"], "[REDACTED]")
        self.assertEqual(attrs["gen_ai.input.messages"], "[REDACTED]")
        self.assertEqual(attrs["api_key"], "[REDACTED]")
        self.assertEqual(attrs["gen_ai.usage.input_tokens"], "120")
        self.assertEqual(events[0]["llm"]["input_tokens"], 120)

    def test_rejects_missing_trace_or_span_id(self) -> None:
        bad = {"resourceSpans": [{"scopeSpans": [{"spans": [{"name": "broken"}]}]}]}
        with self.assertRaises(ValueError):
            convert_otlp_payload(bad)


if __name__ == "__main__":
    unittest.main()
