import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  deleteSession,
  fetchProjects,
  fetchSessionIntelligence,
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
                repeated_commands: [],
                failure_categories: [{ category: 'tool_error', count: 1 }],
              },
              latency: { timed_events: 1, total_duration_ms: 50, max_duration_ms: 50, avg_duration_ms: 50 },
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

  it('throws ApiClientError with server code on non-ok response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ code: 'trace_not_found', message: 'Trace not found' }), { status: 404 })),
    );

    await expect(fetchSessionIntelligence('missing')).rejects.toThrowError(ApiClientError);
  });
});
