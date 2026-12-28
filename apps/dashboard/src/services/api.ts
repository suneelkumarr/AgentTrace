import type {
  DeleteSessionResponse,
  EventRecord,
  EventsListResponse,
  HealthResponse,
  OverviewMetrics,
  ProjectSummary,
  ProjectsListResponse,
  SessionIntelligence,
  SessionSummary,
  SessionsListResponse,
  TraceDetail,
  TraceSummary,
  TracesListResponse,
} from '../types/trace';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    let code = 'http_error';
    let message = `Request failed with status ${res.status}`;
    try {
      const body = (await res.json()) as { code?: string; message?: string };
      if (body.code) code = body.code;
      if (body.message) message = body.message;
    } catch {
      // Non-JSON error response; keep status message
    }
    throw new ApiClientError(res.status, code, message);
  }
  return (await res.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/v1/health');
}

export function fetchOverview(): Promise<OverviewMetrics> {
  return requestJson<OverviewMetrics>('/v1/metrics/overview');
}

export async function fetchSessions(params?: {
  project_id?: string;
  q?: string;
  limit?: number;
  offset?: number;
}): Promise<SessionSummary[]> {
  const query = new URLSearchParams();
  if (params?.project_id) query.set('project_id', params.project_id);
  if (params?.q) query.set('q', params.q);
  if (params?.limit !== undefined) query.set('limit', String(params.limit));
  if (params?.offset !== undefined) query.set('offset', String(params.offset));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  const data = await requestJson<SessionsListResponse>(`/v1/sessions${suffix}`);
  return data.sessions;
}

export async function fetchTraces(params?: {
  session_id?: string;
  status?: string;
  q?: string;
  limit?: number;
  offset?: number;
}): Promise<TraceSummary[]> {
  const query = new URLSearchParams();
  if (params?.session_id) query.set('session_id', params.session_id);
  if (params?.status) query.set('status', params.status);
  if (params?.q) query.set('q', params.q);
  if (params?.limit !== undefined) query.set('limit', String(params.limit));
  if (params?.offset !== undefined) query.set('offset', String(params.offset));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  const data = await requestJson<TracesListResponse>(`/v1/traces${suffix}`);
  return data.traces;
}

export async function fetchEvents(params?: {
  project_id?: string;
  session_id?: string;
  trace_id?: string;
  event_type?: string;
  q?: string;
  limit?: number;
  offset?: number;
}): Promise<EventRecord[]> {
  const query = new URLSearchParams();
  if (params?.project_id) query.set('project_id', params.project_id);
  if (params?.session_id) query.set('session_id', params.session_id);
  if (params?.trace_id) query.set('trace_id', params.trace_id);
  if (params?.event_type) query.set('event_type', params.event_type);
  if (params?.q) query.set('q', params.q);
  if (params?.limit !== undefined) query.set('limit', String(params.limit));
  if (params?.offset !== undefined) query.set('offset', String(params.offset));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  const data = await requestJson<EventsListResponse>(`/v1/events${suffix}`);
  return data.events;
}

export function fetchTraceDetail(traceId: string): Promise<TraceDetail> {
  return requestJson<TraceDetail>(`/v1/traces/${encodeURIComponent(traceId)}`);
}

export async function fetchProjects(params?: {
  q?: string;
  limit?: number;
  offset?: number;
}): Promise<ProjectSummary[]> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.limit !== undefined) query.set('limit', String(params.limit));
  if (params?.offset !== undefined) query.set('offset', String(params.offset));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  const data = await requestJson<ProjectsListResponse>(`/v1/projects${suffix}`);
  return data.projects;
}

export function fetchSessionIntelligence(sessionId: string): Promise<SessionIntelligence> {
  return requestJson<SessionIntelligence>(
    `/v1/sessions/${encodeURIComponent(sessionId)}/intelligence`,
  );
}

export async function deleteSession(sessionId: string): Promise<number> {
  const res = await fetch(`/v1/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new ApiClientError(res.status, 'delete_failed', `Failed to delete session (${res.status})`);
  }
  const data = (await res.json()) as DeleteSessionResponse;
  return data.deleted_events;
}

export function getExportTraceUrl(traceId: string): string {
  return `/v1/export/${encodeURIComponent(traceId)}`;
}
