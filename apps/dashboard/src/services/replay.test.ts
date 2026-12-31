import { describe, expect, it } from 'vitest';
import { buildReplaySteps, findNextErrorIndex, formatReplayOffset, replayDelayMs, summarizeReplay } from './replay';
import type { EventRecord } from '../types/trace';

function event(partial: Partial<EventRecord>): EventRecord {
  return {
    id: 'e1',
    schema_version: '1.0',
    project_id: 'p1',
    session_id: 's1',
    trace_id: 't1',
    span_id: 'sp1',
    parent_span_id: null,
    event_type: 'tool.completed',
    timestamp: '2026-12-28T10:00:00Z',
    ingested_at: '2026-12-28T10:00:00Z',
    attributes_json: '{}',
    ...partial,
  };
}

describe('buildReplaySteps', () => {
  it('sorts chronologically and extracts operational metadata without prompt content', () => {
    const steps = buildReplaySteps([
      event({
        id: 'e3',
        span_id: 'sp3',
        event_type: 'command.executed',
        timestamp: '2026-12-28T10:00:03Z',
        attributes_json: JSON.stringify({
          tool_name: 'bash',
          command: 'npm test --token [REDACTED]',
          operation_status: 'error',
          duration_ms: '1500',
          prompt: 'private prompt',
        }),
      }),
      event({
        id: 'e1',
        span_id: 'sp1',
        event_type: 'agent.started',
        timestamp: '2026-12-28T10:00:00Z',
      }),
      event({
        id: 'e2',
        span_id: 'sp2',
        event_type: 'llm.response',
        timestamp: '2026-12-28T10:00:01Z',
        attributes_json: JSON.stringify({ model: 'gpt-5', provider: 'openai', input_tokens: 120, output_tokens: 30 }),
      }),
    ]);

    expect(steps.map((step) => step.event.id)).toEqual(['e1', 'e2', 'e3']);
    expect(steps[1].category).toBe('llm');
    expect(steps[1].label).toBe('LLM · gpt-5');
    expect(steps[2].category).toBe('command');
    expect(steps[2].isError).toBe(true);
    expect(steps[2].offsetMs).toBe(3000);
    expect(steps[2].label).not.toContain('private prompt');
    expect(steps[2].detail ?? '').not.toContain('private prompt');
  });

  it('handles malformed attributes and timestamps safely', () => {
    const steps = buildReplaySteps([
      event({ id: 'bad-time', timestamp: 'not-a-time', attributes_json: 'not-json' }),
      event({ id: 'good', timestamp: '2026-12-28T10:00:00Z' }),
    ]);
    expect(steps.map((step) => step.event.id)).toEqual(['good', 'bad-time']);
    expect(steps[1].timestampMs).toBeNull();
    expect(steps[1].offsetMs).toBeNull();
    expect(steps[1].status).toBe('success');
  });
});

describe('replay summaries and navigation', () => {
  const steps = buildReplaySteps([
    event({ id: 'e1', event_type: 'llm.response', attributes_json: '{"input_tokens":10,"output_tokens":5,"duration_ms":100}' }),
    event({ id: 'e2', event_type: 'file.modified', timestamp: '2026-12-28T10:00:01Z', attributes_json: '{"file_path":"src/main.ts"}' }),
    event({ id: 'e3', event_type: 'tool.failed', timestamp: '2026-12-28T10:00:02Z', attributes_json: '{"tool_name":"edit","duration_ms":50}' }),
  ]);

  it('summarizes only through the current step', () => {
    expect(summarizeReplay(steps, 1)).toEqual({
      steps: 2,
      errors: 0,
      commands: 0,
      fileChanges: 1,
      inputTokens: 10,
      outputTokens: 5,
      totalDurationMs: 100,
      timedSteps: 1,
    });
    expect(summarizeReplay(steps, 99).errors).toBe(1);
  });

  it('finds the next error and wraps to the first error', () => {
    expect(findNextErrorIndex(steps, 0)).toBe(2);
    expect(findNextErrorIndex(steps, 2)).toBe(2);
  });

  it('bounds playback delay and formats offsets', () => {
    expect(replayDelayMs(steps[0], steps[1], 1)).toBe(1000);
    expect(replayDelayMs(steps[0], steps[1], 4)).toBe(250);
    expect(formatReplayOffset(1250)).toBe('+1.25 s');
    expect(formatReplayOffset(65000)).toBe('+1m 05s');
    expect(formatReplayOffset(null)).toBe('offset unavailable');
  });
});
