"""Live AgentTrace integration demo.

This simulates three real producers writing to one local AgentTrace core:

* ``live-checkout`` - a checkout API fixing a failing test
* ``live-payments`` - a payments worker retrying a gateway call
* ``live-agent`` - a coding agent editing and testing code

Events are emitted one at a time through the Python SDK, exactly as an
integrated project would emit them. Open the dashboard's Live page before
running this script to watch all three projects merge into one stream.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
import uuid
from dataclasses import dataclass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "sdks" / "python"))

from agenttrace import AgentTraceClient, AgentTraceError, create_event


@dataclass(frozen=True)
class Step:
    project_id: str
    session_id: str
    trace_id: str
    span_id: str
    parent_span_id: str | None
    event_type: str
    attributes: dict[str, str]


def scenario(run_id: str) -> list[Step]:
    checkout_session = f"live:checkout:{run_id}:session"
    checkout_trace = f"live:checkout:{run_id}:trace"
    payments_session = f"live:payments:{run_id}:session"
    payments_trace = f"live:payments:{run_id}:trace"
    agent_session = f"live:agent:{run_id}:session"
    agent_trace = f"live:agent:{run_id}:trace"

    def step(project: str, session: str, trace: str, span: str, parent: str | None,
             event_type: str, service: str, message: str, **attrs: str) -> Step:
        attributes = {
            "source": "live-demo",
            "service": service,
            "logger": service,
            "level": "info",
            "message": message,
        }
        attributes.update(attrs)
        return Step(project, session, trace, f"{trace}:{span}",
                    f"{trace}:{parent}" if parent else None, event_type, attributes)

    return [
        step("live-checkout", checkout_session, checkout_trace, "root", None,
             "session.started", "checkout-api", "Checkout API received order ord_1042",
             task="Process checkout ord_1042"),
        step("live-payments", payments_session, payments_trace, "root", None,
             "session.started", "payments-worker", "Payments worker picked up job pay_7781",
             task="Charge payment pay_7781"),
        step("live-agent", agent_session, agent_trace, "root", None,
             "session.started", "coding-agent", "Coding agent started the checkout fix",
             agent_name="coding-agent", task="Fix checkout redirect regression"),
        step("live-agent", agent_session, agent_trace, "agent", "root",
             "agent.started", "coding-agent", "Agent is inspecting the failing checkout flow",
             agent_name="coding-agent", model="demo-model"),
        step("live-checkout", checkout_session, checkout_trace, "validate", "root",
             "tool.started", "checkout-api", "Validating cart and inventory",
             tool_name="ValidateCart"),
        step("live-payments", payments_session, payments_trace, "queue", "root",
             "annotation.created", "payments-worker", "Queue depth is 3; worker is healthy",
             queue_depth="3"),
        step("live-agent", agent_session, agent_trace, "llm", "agent",
             "llm.request", "coding-agent", "Asking the model to locate the redirect loop",
             model="demo-model"),
        step("live-checkout", checkout_session, checkout_trace, "validate", "root",
             "tool.completed", "checkout-api", "Cart validation passed",
             tool_name="ValidateCart", duration_ms="184"),
        step("live-payments", payments_session, payments_trace, "charge", "root",
             "tool.started", "payments-worker", "Charging card through the payment gateway",
             tool_name="PaymentGateway"),
        step("live-agent", agent_session, agent_trace, "llm", "agent",
             "llm.response", "coding-agent", "Model identified the stale session guard",
             model="demo-model", duration_ms="2410"),
        step("live-checkout", checkout_session, checkout_trace, "test-1", "root",
             "command.executed", "checkout-api", "npm test -- checkout",
             command="npm test -- checkout", duration_ms="3920", exit_code="1", level="error"),
        step("live-payments", payments_session, payments_trace, "charge", "root",
             "tool.failed", "payments-worker", "Payment gateway timed out after 5 seconds",
             tool_name="PaymentGateway", duration_ms="5000", level="error",
             error_message="Gateway timeout"),
        step("live-agent", agent_session, agent_trace, "read", "agent",
             "tool.started", "coding-agent", "Reading src/auth/guard.ts",
             tool_name="Read", file_path="src/auth/guard.ts"),
        step("live-checkout", checkout_session, checkout_trace, "test-1", "root",
             "tool.failed", "checkout-api", "Checkout test expected /dashboard but received /login",
             tool_name="Bash", command="npm test -- checkout", duration_ms="3920", level="error",
             error_message="Expected redirect to /dashboard but received /login"),
        step("live-payments", payments_session, payments_trace, "exception", "root",
             "exception.raised", "payments-worker", "Payment attempt failed; scheduling a retry",
             level="error", error_message="Gateway timeout", file_path="src/payments/worker.ts"),
        step("live-agent", agent_session, agent_trace, "edit", "agent",
             "file.modified", "coding-agent", "Updated the session guard",
             tool_name="Edit", file_path="src/auth/guard.ts", duration_ms="640"),
        step("live-payments", payments_session, payments_trace, "retry", "root",
             "annotation.created", "payments-worker", "Retrying payment with backoff",
             level="warning", retry_attempt="2", backoff_ms="1500"),
        step("live-checkout", checkout_session, checkout_trace, "fix", "root",
             "file.modified", "checkout-api", "Applied the redirect guard fix",
             tool_name="Edit", file_path="src/auth/guard.ts", duration_ms="510"),
        step("live-agent", agent_session, agent_trace, "test", "agent",
             "command.executed", "coding-agent", "pytest -q tests/test_checkout.py",
             command="pytest -q tests/test_checkout.py", duration_ms="2860", exit_code="0"),
        step("live-payments", payments_session, payments_trace, "retry", "root",
             "tool.completed", "payments-worker", "Payment retry succeeded",
             tool_name="PaymentGateway", duration_ms="920", retry_attempt="2"),
        step("live-checkout", checkout_session, checkout_trace, "test-2", "root",
             "command.executed", "checkout-api", "npm test -- checkout",
             command="npm test -- checkout", duration_ms="3610", exit_code="0"),
        step("live-payments", payments_session, payments_trace, "deploy-check", "root",
             "command.executed", "payments-worker", "Deploy check completed; demo token is redacted before storage",
             command="deploy --token DEMO_ONLY_NOT_A_SECRET", duration_ms="780", exit_code="0",
             api_key="DEMO_ONLY_NOT_A_SECRET"),
        step("live-agent", agent_session, agent_trace, "agent", "root",
             "agent.completed", "coding-agent", "Agent completed the checkout fix",
             agent_name="coding-agent", model="demo-model", duration_ms="18400"),
        step("live-checkout", checkout_session, checkout_trace, "root", None,
             "session.completed", "checkout-api", "Checkout order completed successfully",
             status="completed"),
        step("live-payments", payments_session, payments_trace, "root", None,
             "session.completed", "payments-worker", "Payment job completed after one retry",
             status="completed"),
        step("live-agent", agent_session, agent_trace, "root", None,
             "session.completed", "coding-agent", "Coding-agent session completed",
             status="completed"),
    ]


def emit_step(client: AgentTraceClient, step: Step, run_id: str, sequence: int, dry_run: bool) -> None:
    event = create_event(
        project_id=step.project_id,
        session_id=step.session_id,
        trace_id=step.trace_id,
        span_id=step.span_id,
        parent_span_id=step.parent_span_id,
        event_id=f"live:{run_id}:evt_{sequence:03d}",
        event_type=step.event_type,
        attributes=step.attributes,
    )
    if dry_run:
        print(json.dumps(event))
        return
    result = client.emit_event(event)
    print(
        f"[{sequence:02d}] {step.project_id:<14} {step.event_type:<20} "
        f"{step.attributes['message']} (accepted={result.get('accepted')})",
        flush=True,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Emit a live multi-service AgentTrace demo")
    parser.add_argument("--endpoint", default=os.environ.get("AGENTTRACE_ENDPOINT", "http://127.0.0.1:8080"))
    parser.add_argument("--interval", type=float, default=0.8, help="Seconds between events (default: 0.8)")
    parser.add_argument("--cycles", type=int, default=1, help="How many demo runs to emit (default: 1)")
    parser.add_argument("--run-id", default=None, help="Stable run ID; reusing it makes event IDs idempotent")
    parser.add_argument("--dry-run", action="store_true", help="Print canonical JSONL instead of sending events")
    args = parser.parse_args()

    if args.interval < 0:
        parser.error("--interval must be zero or greater")
    if args.cycles < 1:
        parser.error("--cycles must be at least 1")

    client = AgentTraceClient(args.endpoint)
    if not args.dry_run:
        try:
            health = client.health()
        except AgentTraceError as exc:
            print(f"AgentTrace core is not reachable at {args.endpoint}: {exc}", file=sys.stderr)
            print("Start it first, for example: agenttrace-core serve --db agenttrace-live-demo.db --port 8080", file=sys.stderr)
            return 2
        print(f"Connected to {health.get('service')} {health.get('version')} at {args.endpoint}")
        print("Open the dashboard Live page now; events from three projects will merge into one stream.")

    base_run_id = args.run_id or uuid.uuid4().hex[:8]
    for cycle in range(1, args.cycles + 1):
        run_id = base_run_id if args.cycles == 1 else f"{base_run_id}-{cycle}"
        steps = scenario(run_id)
        for sequence, step in enumerate(steps, start=1):
            emit_step(client, step, run_id, sequence, args.dry_run)
            if sequence < len(steps) and args.interval:
                time.sleep(args.interval)

    if not args.dry_run:
        print("Done. In Live, filter by project or category, pause the stream, or inspect any trace.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
