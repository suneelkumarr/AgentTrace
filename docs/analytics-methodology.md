# Analytics Methodology

AgentTrace distinguishes **observed**, **partial**, **estimated**, and **unavailable** telemetry. Missing or malformed data is never converted into a successful outcome, a zero duration, or a zero cost.

## Shared event contract

The canonical schema in `packages/event-schema/` is the source of truth. Typed nested `agent`, `llm`, `tool`, and `operation` metadata takes precedence over legacy string attributes. At ingestion, canonical values are flattened into reserved attributes for storage compatibility and each value records its source in a sibling `*_source` attribute.

Event type describes the operation and operation status describes its outcome. For example, a failed shell command remains `command.executed` with `operation.status = "error"` and a non-zero exit code; it is not relabeled as a generic tool failure. Legacy attributes and provider aliases are documented compatibility fallbacks in the event-schema README.

## Outcome and failure analytics

- Outcome-bearing operations are grouped by span so duplicate signals for the same operation, such as `command.executed` plus `tool.failed` on one span, count once.
- A failure signal wins over weaker success signals for the same span. Failure categories are `exception`, `command_error`, `tool_error`, `span_error`, and `operation_error`.
- `command.executed` without a valid status or exit code has an **unknown** outcome. Unknown outcomes are reported separately and are never counted as success.
- Session intelligence reports outcome coverage, malformed-attribute events, missing command values, a `high` / `medium` / `low` / `unavailable` confidence status, and source event IDs for every failure category.
- Repeated-command analysis reports success, error, and unknown counts; first and last observation; total and maximum observed duration when available; source event IDs; and a deterministic heuristic such as `likely_retry_loop`, `repeated_failure`, or `repeated_verification_or_retry`.

## Latency

Latency uses one representative duration per distinct eligible operation. It reports:

- `status`: `observed`, `partial`, or `unavailable`
- eligible, timed, missing-duration, invalid-duration, and malformed-attribute counts
- duration coverage percentage
- total, minimum, maximum, and average duration
- p50, p90, p95, and p99 duration from the sorted observed durations
- the slowest event, its label, and its share of total observed duration as a bottleneck signal
- source, missing, and invalid event IDs for auditability

When no valid duration exists, duration aggregates and percentiles are `null`, not zero. When some eligible operations lack valid durations, the summary is `partial` and the missing/invalid event IDs are exposed.

## Cost estimation

Cost estimation requires an explicit dated `ModelPrice` table. AgentTrace never hardcodes model prices.

- Pricing rows are validated for a non-empty model, a real `YYYY-MM-DD` effective date, and finite, non-negative input/output prices within the supported range.
- With `as_of_date`, the selected row is the latest valid row for the model effective on or before that date. Without it, the latest valid row is selected.
- Duplicate rows for the selected model and effective date are ambiguous and make the estimate unavailable rather than silently choosing one.
- Invalid rows are counted. An estimate can therefore be `estimated_with_warnings` when a valid row was selected but other rows were invalid.
- If pricing is unavailable, `pricing_available` is `false`, `effective_date` and `estimated_usd` are `null`, and `status` plus `reason` explain why.

## Session comparison

Session comparison reports event, distinct failed-operation, and unknown-outcome counts for both sessions, plus their deltas. Unknown outcomes remain visible so a lower error count is not mistaken for a proven improvement when outcome coverage changed.
