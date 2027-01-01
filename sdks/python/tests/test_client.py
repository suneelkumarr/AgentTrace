import json
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agenttrace import AgentTraceClient, AgentTraceError, create_event


class _FakeResponse:
    def __init__(self, payload: dict) -> None:
        self._data = json.dumps(payload).encode("utf-8")

    def read(self) -> bytes:
        return self._data

    def __enter__(self) -> "_FakeResponse":
        return self

    def __exit__(self, *args: object) -> None:
        return None


class PythonSdkTests(unittest.TestCase):
    def test_create_event_sets_schema_and_utc_timestamp(self) -> None:
        ev = create_event(
            project_id="proj_1",
            session_id="sess_1",
            trace_id="trace_1",
            event_type="command.executed",
            attributes={"command": "legacy command"},
            agent={"name": "coding-agent", "provider": "custom"},
            llm={"provider": "example", "model": "model-1", "input_tokens": 10, "output_tokens": 5},
            tool={"name": "terminal"},
            operation={"status": "error", "duration_ms": 120, "command": "pytest", "exit_code": 1},
        )
        self.assertEqual(ev["schema_version"], "1.0")
        self.assertTrue(ev["timestamp"].endswith("Z"))
        self.assertEqual(ev["attributes"], {"command": "legacy command"})
        self.assertEqual(ev["agent"]["provider"], "custom")
        self.assertEqual(ev["llm"]["input_tokens"], 10)
        self.assertEqual(ev["tool"]["name"], "terminal")
        self.assertEqual(ev["operation"]["exit_code"], 1)

    def test_emit_event_and_emit_jsonl(self) -> None:
        client = AgentTraceClient("http://127.0.0.1:8080")
        ev = create_event(
            project_id="proj_1",
            session_id="sess_1",
            trace_id="trace_1",
            event_type="session.started",
        )
        with patch("urllib.request.urlopen", return_value=_FakeResponse({"accepted": 1, "trace_id": "trace_1"})):
            res = client.emit_event(ev)
            self.assertEqual(res["accepted"], 1)

        with patch("urllib.request.urlopen", return_value=_FakeResponse({"accepted": 1, "trace_count": 1})):
            res_batch = client.emit_jsonl([ev])
            self.assertEqual(res_batch["trace_count"], 1)

    def test_api_token_is_sent_as_bearer_header(self) -> None:
        client = AgentTraceClient("http://127.0.0.1:8080", api_token="test-token")
        captured: dict[str, object] = {}

        def fake_urlopen(req: object, timeout: float) -> _FakeResponse:
            captured["authorization"] = req.get_header("Authorization")  # type: ignore[attr-defined]
            captured["timeout"] = timeout
            return _FakeResponse({"status": "ok"})

        with patch("urllib.request.urlopen", side_effect=fake_urlopen):
            self.assertEqual(client.health()["status"], "ok")
        self.assertEqual(captured["authorization"], "Bearer test-token")

        with patch.dict(os.environ, {"AGENTTRACE_API_TOKEN": "env-token"}):
            self.assertEqual(AgentTraceClient("http://127.0.0.1:8080").api_token, "env-token")

    def test_connection_failure_raises_agenttrace_error(self) -> None:
        client = AgentTraceClient("http://127.0.0.1:1")
        with self.assertRaises(AgentTraceError):
            client.health()


if __name__ == "__main__":
    unittest.main()
