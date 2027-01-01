import { randomUUID } from 'node:crypto';

export class AgentTraceError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'AgentTraceError';
    this.status = status;
  }
}

export function createEvent({
  projectId,
  sessionId,
  traceId,
  eventType,
  spanId = `sp_${randomUUID().slice(0, 12)}`,
  parentSpanId = null,
  eventId = `evt_${randomUUID().slice(0, 12)}`,
  timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  attributes = null,
  agent = null,
  llm = null,
  tool = null,
  operation = null,
}) {
  return {
    schema_version: '1.0',
    event_id: eventId,
    project_id: projectId,
    session_id: sessionId,
    trace_id: traceId,
    span_id: spanId,
    parent_span_id: parentSpanId,
    event_type: eventType,
    timestamp,
    attributes,
    ...(agent ? { agent } : {}),
    ...(llm ? { llm } : {}),
    ...(tool ? { tool } : {}),
    ...(operation ? { operation } : {}),
  };
}

export class AgentTraceClient {
  constructor(endpoint = 'http://127.0.0.1:8080', apiToken = process.env.AGENTTRACE_API_TOKEN) {
    this.endpoint = endpoint.replace(/\/+$/, '');
    this.apiToken = apiToken;
  }

  async #request(method, path, body, contentType = 'application/json') {
    let res;
    try {
      const headers = {};
      if (body !== undefined) headers['Content-Type'] = contentType;
      if (this.apiToken) headers.Authorization = `Bearer ${this.apiToken}`;
      res = await fetch(`${this.endpoint}${path}`, {
        method,
        headers,
        body,
      });
    } catch (err) {
      throw new AgentTraceError(err instanceof Error ? err.message : 'Connection failed');
    }

    if (!res.ok) {
      const text = await res.text();
      throw new AgentTraceError(`HTTP ${res.status}: ${text}`, res.status);
    }
    return res.json();
  }

  health() {
    return this.#request('GET', '/v1/health');
  }

  emitEvent(event) {
    return this.#request('POST', '/v1/events', JSON.stringify(event));
  }

  emitJsonl(events) {
    const lines = events.map((ev) => JSON.stringify(ev)).join('\n');
    return this.#request('POST', '/v1/events/jsonl', lines, 'text/plain');
  }
}
