// Minimal Node.js service integration example.
// Run the AgentTrace core and dashboard first, open Live, then run:
//   node examples/live-demo/node-service.mjs
import { AgentTraceClient, createEvent } from '../../sdks/node/src/index.mjs';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const endpointIndex = args.indexOf('--endpoint');
const endpoint = endpointIndex >= 0
  ? args[endpointIndex + 1]
  : process.env.AGENTTRACE_ENDPOINT ?? 'http://127.0.0.1:8080';
const runId = Date.now().toString(36);
const projectId = 'live-node-api';
const sessionId = `live:node:${runId}:session`;
const traceId = `live:node:${runId}:trace`;
const client = new AgentTraceClient(endpoint);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const steps = [
  ['root', null, 'session.started', 'Node API received a profile request', { task: 'Load user profile' }],
  ['cache', 'root', 'tool.started', 'Checking the profile cache', { tool_name: 'Redis' }],
  ['cache', 'root', 'tool.completed', 'Profile cache hit', { tool_name: 'Redis', duration_ms: '18' }],
  ['render', 'root', 'command.executed', 'npm run render:profile', { command: 'npm run render:profile', duration_ms: '640', exit_code: '0' }],
  ['root', null, 'session.completed', 'Node API profile request completed', { status: 'completed' }],
];

if (!dryRun) {
  const health = await client.health();
  console.log(`Connected to ${health.service} ${health.version} at ${endpoint}`);
}

for (const [index, [span, parent, eventType, message, extra]] of steps.entries()) {
  const event = createEvent({
    projectId,
    sessionId,
    traceId,
    spanId: `${traceId}:${span}`,
    parentSpanId: parent ? `${traceId}:${parent}` : null,
    eventId: `live:node:${runId}:evt_${String(index + 1).padStart(3, '0')}`,
    eventType,
    attributes: {
      source: 'live-demo',
      service: 'node-api',
      logger: 'node-api',
      level: 'info',
      message,
      ...extra,
    },
  });
  if (dryRun) {
    console.log(JSON.stringify(event));
  } else {
    const result = await client.emitEvent(event);
    console.log(`[${index + 1}] ${projectId} ${eventType} - ${message} (accepted=${result.accepted})`);
    if (index < steps.length - 1) await sleep(700);
  }
}
