import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  deleteSession,
  fetchEvents,
  fetchProjects,
  fetchSessionIntelligence,
  fetchSessions,
  fetchTraces,
  getExportTraceUrl,
} from './api';

describe('api client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('builds encoded export URL', () => {
    expect(getExportTraceUrl('trace/1')).toBe('/v1/export/trace%2F1');
  });

  it('fetches projects and session intelligence', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.startsWith('/v1/projects')) {
          return new Response(JSON.stringify({ projects: [{ id: 'p1', name: 'p1' }] }), { status: 200 });
        }
        if (url.includes('/intelligence')) {
          return new Response(
            JSON.stringify({
              anomalies: {
                session_id: 's1',
                total_events: 2,
                error_count: 1,
                error_event_ids: ['evt_error'],
                outcome_operations: 1,
                known_outcome_operations: 1,
                unknown_outcome_operations: 0,
                outcome_coverage_percent: 100,
                confidence: 'high',
                command_events: 0,
                missing_command_events: 0,
                malformed_attribute_events: 0,
                repeated_commands: [],
                failure_categories: [{ category: 'tool_error', count: 1, event_ids: ['evt_error'] }],
              },
              latency: {
                status: 'observed',
                eligible_operations: 1,
                timed_events: 1,
                missing_duration_events: 0,
                invalid_duration_events: 0,
                malformed_attribute_events: 0,
                coverage_percent: 100,
                total_duration_ms: 50,
                min_duration_ms: 50,
                max_duration_ms: 50,
                avg_duration_ms: 50,
                p50_duration_ms: 50,
                p90_duration_ms: 50,
                p95_duration_ms: 50,
                p99_duration_ms: 50,
                slowest_event_id: 'evt_error',
                slowest_label: 'tool.failed',
                slowest_share_percent: 100,
                source_event_ids: ['evt_error'],
                missing_event_ids: [],
                invalid_event_ids: [],
              },
            }),
            { status: 200 },
          );
        }
        return new Response(JSON.stringify({ deleted_events: 2 }), { status: 200 });
      }),
    );

    const projects = await fetchProjects();
    expect(projects).toEqual([{ id: 'p1', name: 'p1' }]);

    const intel = await fetchSessionIntelligence('s1');
    expect(intel.anomalies.error_count).toBe(1);

    const deleted = await deleteSession('s1');
    expect(deleted).toBe(2);
  });

  it('fetches merged live events with filters', async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        urls.push(url);
        return new Response(
          JSON.stringify({ events: [{ id: 'evt_1', event_type: 'command.executed', project_id: 'demo-web' }] }),
          { status: 200 },
        );
      }),
    );

    const events = await fetchEvents({ project_id: 'demo-web', q: 'pytest', limit: 100 });

    expect(urls).toEqual(['/v1/events?project_id=demo-web&q=pytest&limit=100']);
    expect(events[0].event_type).toBe('command.executed');
  });

  it('throws ApiClientError with server code on non-ok response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ code: 'trace_not_found', message: 'Trace not found' }), { status: 404 })),
    );

    await expect(fetchSessionIntelligence('missing')).rejects.toThrowError(ApiClientError);
  });

  it('builds server-side search and pagination queries', async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        urls.push(url);
        if (url.startsWith('/v1/projects')) {
          return new Response(JSON.stringify({ projects: [] }), { status: 200 });
        }
        if (url.startsWith('/v1/sessions')) {
          return new Response(JSON.stringify({ sessions: [] }), { status: 200 });
        }
        return new Response(JSON.stringify({ traces: [] }), { status: 200 });
      }),
    );

    await fetchProjects({ q: 'billing app', limit: 20, offset: 40 });
    await fetchSessions({ q: 'claude-code:billing-app:s1', limit: 20, offset: 0 });
    await fetchTraces({ status: 'error', q: 'trace 1', limit: 20, offset: 20 });

    expect(urls).toEqual([
      '/v1/projects?q=billing+app&limit=20&offset=40',
      '/v1/sessions?q=claude-code%3Abilling-app%3As1&limit=20&offset=0',
      '/v1/traces?status=error&q=trace+1&limit=20&offset=20',
    ]);
  });
});
