import { describe, expect, it } from 'vitest';
import { buildSpanTreeRows, formatAttributesJson } from './spanTree';
import type { EventRecord, SpanRecord } from '../types/trace';

describe('buildSpanTreeRows', () => {
  it('builds parent-child hierarchy with depth and attaches events', () => {
    const spans: SpanRecord[] = [
      { id: 'sp2', trace_id: 't1', parent_id: 'sp1', name: 'tool.completed', status: 'ok', started_at: '2026-12-27T10:00:01Z' },
      { id: 'sp1', trace_id: 't1', parent_id: null, name: 'agent.started', status: 'ok', started_at: '2026-12-27T10:00:00Z' },
    ];
    const events: EventRecord[] = [
      {
        id: 'e1',
        schema_version: '1.0',
        project_id: 'p1',
        session_id: 's1',
        trace_id: 't1',
        span_id: 'sp2',
        parent_span_id: 'sp1',
        event_type: 'tool.completed',
        timestamp: '2026-12-27T10:00:01Z',
        ingested_at: '2026-12-27T10:00:01Z',
        attributes_json: '{"command":"blood test"}',
      },
    ];

    const rows = buildSpanTreeRows(spans, events);
    expect(rows).toHaveLength(2);
    expect(rows[0].span.id).toBe('sp1');
    expect(rows[0].depth).toBe(0);
    expect(rows[1].span.id).toBe('sp2');
    expect(rows[1].depth).toBe(1);
    expect(rows[1].orphanParent).toBe(false);
    expect(rows[1].events).toHaveLength(1);
  });

  it('marks missing parent spans as orphanParent without dropping them', () => {
    const spans: SpanRecord[] = [
      { id: 'sp2', trace_id: 't1', parent_id: 'missing_sp', name: 'tool.failed', status: 'error', started_at: '2026-12-27T10:00:01Z' },
    ];
    const rows = buildSpanTreeRows(spans, []);
    expect(rows).toHaveLength(1);
    expect(rows[0].depth).toBe(0);
    expect(rows[0].orphanParent).toBe(true);
  });

  it('handles self-referential cycle safely without infinite recursion', () => {
    const spans: SpanRecord[] = [
      { id: 'sp1', trace_id: 't1', parent_id: 'sp1', name: 'span.started', status: 'ok', started_at: '2026-12-27T10:00:00Z' },
    ];
    const rows = buildSpanTreeRows(spans, []);
    expect(rows).toHaveLength(1);
    expect(rows[0].span.id).toBe('sp1');
  });
});

describe('formatAttributesJson', () => {
  it('pretty-prints valid JSON and falls back cleanly on malformed input', () => {
    expect(formatAttributesJson('{"a":"b"}')).toBe('{\n  "a": "b"\n}');
    expect(formatAttributesJson('not-json')).toBe('not-json');
  });
});
