export interface ProjectSummary {
  id: string;
  name: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
}

export interface OverviewMetrics {
  total_projects: number;
  total_sessions: number;
  total_traces: number;
  error_traces: number;
  total_spans: number;
  total_events: number;
}

export interface SessionSummary {
  id: string;
  project_id: string;
  started_at: string;
  status: string;
}

export interface TraceSummary {
  id: string;
  session_id: string;
  status: string;
  started_at: string;
}

export interface SpanRecord {
  id: string;
  trace_id: string;
  parent_id: string | null;
  name: string;
  status: string;
  started_at: string;
}

export interface EventRecord {
  id: string;
  schema_version: string;
  project_id: string;
  session_id: string;
  trace_id: string;
  span_id: string;
  parent_span_id: string | null;
  event_type: string;
  timestamp: string;
  ingested_at: string;
  attributes_json: string;
}

export interface TraceDetail {
  trace: TraceSummary;
  spans: SpanRecord[];
  events: EventRecord[];
}

export interface RepeatedCommand {
  command: string;
  count: number;
  success_count: number;
  error_count: number;
  unknown_count: number;
  event_ids: string[];
  first_seen_at: string;
  last_seen_at: string;
  total_duration_ms: number | null;
  max_duration_ms: number | null;
  heuristic: string;
}

export interface FailureCategoryCount {
  category: string;
  count: number;
  event_ids: string[];
}

export interface SessionAnomalies {
  session_id: string;
  total_events: number;
  error_count: number;
  error_event_ids: string[];
  outcome_operations: number;
  known_outcome_operations: number;
  unknown_outcome_operations: number;
  outcome_coverage_percent: number | null;
  confidence: string;
  command_events: number;
  missing_command_events: number;
  malformed_attribute_events: number;
  repeated_commands: RepeatedCommand[];
  failure_categories: FailureCategoryCount[];
}

export interface LatencySummary {
  status: string;
  eligible_operations: number;
  timed_events: number;
  missing_duration_events: number;
  invalid_duration_events: number;
  malformed_attribute_events: number;
  coverage_percent: number | null;
  total_duration_ms: number | null;
  min_duration_ms: number | null;
  max_duration_ms: number | null;
  avg_duration_ms: number | null;
  p50_duration_ms: number | null;
  p90_duration_ms: number | null;
  p95_duration_ms: number | null;
  p99_duration_ms: number | null;
  slowest_event_id: string | null;
  slowest_label: string | null;
  slowest_share_percent: number | null;
  source_event_ids: string[];
  missing_event_ids: string[];
  invalid_event_ids: string[];
}

export interface SessionIntelligence {
  anomalies: SessionAnomalies;
  latency: LatencySummary;
}

export interface BatchTracesResponse {
  accepted: number;
  trace_count: number;
  orphan_parents: number;
  cyclic_spans: number;
}

export interface SessionDetail {
  session: SessionSummary;
  traces: TraceSummary[];
}

export interface DeleteSessionResponse {
  deleted_events: number;
}

export interface IngestResponse {
  accepted: number;
  trace_id: string;
}

export interface ProjectsListResponse {
  projects: ProjectSummary[];
}

export interface SessionsListResponse {
  sessions: SessionSummary[];
}

export interface TracesListResponse {
  traces: TraceSummary[];
}

export interface EventsListResponse {
  events: EventRecord[];
}

export interface CostEstimate {
  model: string;
  effective_date: string | null;
  as_of_date: string | null;
  input_tokens: number;
  output_tokens: number;
  estimated_usd: number | null;
  pricing_available: boolean;
  status: string;
  reason: string;
  invalid_pricing_rows: number;
  matching_pricing_rows: number;
}

export interface SessionComparison {
  left_session_id: string;
  right_session_id: string;
  left_events: number;
  right_events: number;
  left_errors: number;
  right_errors: number;
  left_unknown_outcomes: number;
  right_unknown_outcomes: number;
  event_delta: number;
  error_delta: number;
  unknown_outcome_delta: number;
}
