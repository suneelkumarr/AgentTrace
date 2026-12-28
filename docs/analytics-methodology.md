# Analytics Methodology

AgentTrace distinguishes **observed**, **estimated**, and **unavailable** telemetry:

1. **Latency (`summarize_latency`):**
   - Computed from observed `duration_ms` attributes (`timed_events`, `total_duration_ms`, `max_duration_ms`, `avg_duration_ms`).
   - Events without a valid numeric `duration_ms` are excluded from `timed_events` rather than guessed.
2. **Repeated Commands & Failure Categorization (`analyze_session_anomalies`):**
   - Deterministic count of identical trimmed `command` attributes occurring `> 1` time in a session.
   - Failures are categorized deterministically by canonical `event_type` (`tool.failed` → `tool_error`, `span.failed` → `span_error`, `exception.raised` → `exception`).
3. **Cost Estimation (`estimate_cost`):**
   - Requires an explicit, dated `ModelPrice` table (`model`, `effective_date`, `input_per_1m_usd`, `output_per_1m_usd`).
   - Never hardcodes model prices; if a model is absent, `pricing_available` is `false` and `estimated_usd` is `0.0`.
4. **Session Comparison (`compare_sessions`):**
   - Computes observed `event_delta` and `error_delta` between `left_session_id` and `right_session_id`.
