import { AgentTraceClient, createEvent } from '../../sdks/node/src/index.mjs';

const events = [
  createEvent({
    projectId: 'example-node',
    sessionId: 'sess_node_01',
    traceId: 'trace_node_01',
    spanId: 'sp_root',
    eventType: 'session.started',
  }),
  createEvent({
    projectId: 'example-node',
    sessionId: 'sess_node_01',
    traceId: 'trace_node_01',
    spanId: 'sp_tool',
    parentSpanId: 'sp_root',
    eventType: 'file.modified',
    attributes: { file_path: 'src/index.ts', duration_ms: '45' },
  }),
  createEvent({
    projectId: 'example-node',
    sessionId: 'sess_node_01',
    traceId: 'trace_node_01',
    spanId: 'sp_done',
    parentSpanId: 'sp_root',
    eventType: 'session.completed',
  }),
];

if (process.argv.includes('--jsonl')) {
  for (const ev of events) {
    console.log(JSON.stringify(ev));
  }
} else {
  const client = new AgentTraceClient();
  const res = await client.emitJsonl(events);
  console.log(JSON.stringify(res));
}
