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
      attributes: { command: 'legacy command' },
      agent: { name: 'coding-agent', provider: 'custom' },
      llm: { provider: 'example', model: 'model-1', input_tokens: 10, output_tokens: 5 },
      tool: { name: 'terminal' },
      operation: { status: 'error', duration_ms: 120, command: 'npm test', exit_code: 1 },
    });
    assert.equal(ev.schema_version, '1.0');
    assert.equal(ev.timestamp.endsWith('Z'), true);
    assert.deepEqual(ev.attributes, { command: 'legacy command' });
    assert.equal(ev.agent.provider, 'custom');
    assert.equal(ev.llm.input_tokens, 10);
    assert.equal(ev.tool.name, 'terminal');
    assert.equal(ev.operation.exit_code, 1);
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

  it('sends the API token as a bearer header', async () => {
    let seen;
    globalThis.fetch = async (url, options) => {
      seen = { url, options };
      return new Response(JSON.stringify({ status: 'ok' }), { status: 200 });
    };

    const client = new AgentTraceClient('http://127.0.0.1:8080', 'test-token');
    await client.health();
    assert.equal(seen.options.headers.Authorization, 'Bearer test-token');

    process.env.AGENTTRACE_API_TOKEN = 'env-token';
    try {
      assert.equal(new AgentTraceClient().apiToken, 'env-token');
    } finally {
      delete process.env.AGENTTRACE_API_TOKEN;
    }
  });

  it('throws AgentTraceError on HTTP error response', async () => {
    globalThis.fetch = async () => new Response('bad request', { status: 400 });
    const client = new AgentTraceClient();
    await assert.rejects(() => client.health(), AgentTraceError);
  });
});
