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
}

export interface FailureCategoryCount {
  category: string;
  count: number;
}

export interface SessionAnomalies {
  session_id: string;
  total_events: number;
  error_count: number;
  repeated_commands: RepeatedCommand[];
  failure_categories: FailureCategoryCount[];
}

export interface LatencySummary {
  timed_events: number;
  total_duration_ms: number;
  max_duration_ms: number;
  avg_duration_ms: number;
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
  effective_date: string;
  input_tokens: number;
  output_tokens: number;
  estimated_usd: number;
  pricing_available: boolean;
}

export interface SessionComparison {
  left_session_id: string;
  right_session_id: string;
  left_events: number;
  right_events: number;
  left_errors: number;
  right_errors: number;
  event_delta: number;
  error_delta: number;
}
