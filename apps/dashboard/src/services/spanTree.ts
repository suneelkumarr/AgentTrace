import type { EventRecord, SpanRecord } from '../types/trace';

export interface SpanTreeRow {
  span: SpanRecord;
  depth: number;
  orphanParent: boolean;
  events: EventRecord[];
}

/**
 * Builds a deterministic depth-annotated list of spans for waterfall rendering,
 * safely handling missing/out-of-order parent spans and cycles.
 */
export function buildSpanTreeRows(spans: SpanRecord[], events: EventRecord[]): SpanTreeRow[] {
  const byId = new Map<string, SpanRecord>();
  const childrenMap = new Map<string | null, SpanRecord[]>();
  const eventsBySpan = new Map<string, EventRecord[]>();

  for (const span of spans) {
    byId.set(span.id, span);
  }
  for (const ev of events) {
    const list = eventsBySpan.get(ev.span_id) ?? [];
    list.push(ev);
    eventsBySpan.set(ev.span_id, list);
  }

  for (const span of spans) {
    const hasParent = span.parent_id !== null && byId.has(span.parent_id);
    const parentKey = hasParent ? span.parent_id : null;
    const list = childrenMap.get(parentKey) ?? [];
    list.push(span);
    childrenMap.set(parentKey, list);
  }

  const rows: SpanTreeRow[] = [];
  const visited = new Set<string>();

  function visit(span: SpanRecord, depth: number) {
    if (visited.has(span.id)) return;
    visited.add(span.id);
    const orphanParent = span.parent_id !== null && !byId.has(span.parent_id);
    rows.push({
      span,
      depth,
      orphanParent,
      events: eventsBySpan.get(span.id) ?? [],
    });
    const children = childrenMap.get(span.id) ?? [];
    for (const child of children) {
      visit(child, depth + 1);
    }
  }

  const roots = childrenMap.get(null) ?? [];
  for (const root of roots) {
    visit(root, 0);
  }
  // Fallback for any disconnected cycle
  for (const span of spans) {
    if (!visited.has(span.id)) {
      visit(span, 0);
    }
  }

  return rows;
}

export function formatAttributesJson(raw: string): string {
  try {
    const parsed: unknown = JSON.parse(raw);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return raw;
  }
}
