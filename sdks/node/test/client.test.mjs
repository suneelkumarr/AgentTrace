import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { AgentTraceClient, AgentTraceError, createEvent } from '../src/index.mjs';

describe('AgentTrace Node SDK', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('creates canonical v1 events with UTC timestamp', () => {
    const ev = createEvent({
      projectId: 'proj_node',
      sessionId: 'sess_node',
      traceId: 'trace_node',
      eventType: 'command.executed',
      attributes: { command: 'npm test' },
    });
    assert.equal(ev.schema_version, '1.0');
    assert.equal(ev.timestamp.endsWith('Z'), true);
    assert.deepEqual(ev.attributes, { command: 'npm test' });
  });

  it('emits single event and JSONL batch', async () => {
    globalThis.fetch = async (url) => {
      if (url.endsWith('/v1/events')) {
        return new Response(JSON.stringify({ accepted: 1, trace_id: 'trace_node' }), { status: 200 });
      }
      return new Response(JSON.stringify({ accepted: 2, trace_count: 1 }), { status: 200 });
    };

    const client = new AgentTraceClient('http://127.0.0.1:8080');
    const ev = createEvent({
      projectId: 'proj_node',
      sessionId: 'sess_node',
      traceId: 'trace_node',
      eventType: 'session.started',
    });

    const single = await client.emitEvent(ev);
    assert.equal(single.accepted, 1);

    const batch = await client.emitJsonl([ev, ev]);
    assert.equal(batch.accepted, 2);
  });

  it('throws AgentTraceError on HTTP error response', async () => {
    globalThis.fetch = async () => new Response('bad request', { status: 400 });
    const client = new AgentTraceClient();
    await assert.rejects(() => client.health(), AgentTraceError);
  });
});
