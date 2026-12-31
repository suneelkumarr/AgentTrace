import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverBlood = fs.readFileSync(
  path.join(rootDir, 'crates/agenttrace-core/src/api/server.blood'),
  'utf8',
);
const restDoc = fs.readFileSync(path.join(rootDir, 'docs/api/rest-api.md'), 'utf8');
const dashboardApi = fs.readFileSync(
  path.join(rootDir, 'apps/dashboard/src/services/api.ts'),
  'utf8',
);
const dashboardTypes = fs.readFileSync(
  path.join(rootDir, 'apps/dashboard/src/types/trace.ts'),
  'utf8',
);

// Extract routes from b.add(http.Method.X, "/v1/...", id)
const routeRegex = /b\.add\(http\.Method\.([A-Za-z]+),\s*"(\/v1\/[^"]+)",\s*\d+\)/g;
const serverRoutes = [];
for (const m of serverBlood.matchAll(routeRegex)) {
  serverRoutes.push({ method: m[1].toUpperCase(), path: m[2] });
}

assert.equal(serverRoutes.length, 18, `Expected 18 routes in server.blood, found ${serverRoutes.length}`);

for (const r of serverRoutes) {
  const docToken = `\`${r.method}\` | \`${r.path}\``;
  assert.equal(
    restDoc.includes(docToken),
    true,
    `docs/api/rest-api.md is missing documented route: ${docToken}`,
  );
}

// Verify every /v1/... path called in dashboard api.ts exists in serverRoutes (normalizing template params)
const dashPaths = [...dashboardApi.matchAll(/`(\/v1\/[^`]+)`|'(\/v1\/[^']+)'/g)]
  .map((m) => (m[1] ?? m[2]).replace(/\$\{suffix\}$/, '').split('?')[0].replace(/\$\{[^}]+\}/g, '{id}'));

const serverPaths = new Set(serverRoutes.map((r) => r.path));
for (const dp of dashPaths) {
  const normalized = dp.replace('{id}', '{provider}');
  assert.equal(
    serverPaths.has(dp) || serverPaths.has(normalized),
    true,
    `Dashboard calls undocumented/missing server path: ${dp}`,
  );
}

function readBloodSources(dir) {
  const sources = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      sources.push(...readBloodSources(entryPath));
    } else if (entry.name.endsWith('.blood')) {
      sources.push(fs.readFileSync(entryPath, 'utf8'));
    }
  }
  return sources;
}

function parseBloodStructs(sources) {
  const structs = new Map();
  const structRegex = /pub struct (\w+) \{([\s\S]*?)\n\}/g;
  for (const source of sources) {
    for (const match of source.matchAll(structRegex)) {
      const fields = [];
      for (const line of match[2].split('\n')) {
        const field = line.trim().match(/^pub (\w+): (.+)$/);
        if (field) fields.push([field[1], mapBloodType(field[2].trim())]);
      }
      structs.set(match[1], fields);
    }
  }
  return structs;
}

function parseTypeScriptInterfaces(source) {
  const interfaces = new Map();
  const interfaceRegex = /export interface (\w+) \{([\s\S]*?)\n\}/g;
  for (const match of source.matchAll(interfaceRegex)) {
    const fields = [];
    for (const line of match[2].split('\n')) {
      const field = line.trim().match(/^(\w+): ([^;]+);$/);
      if (field) fields.push([field[1], field[2].trim()]);
    }
    interfaces.set(match[1], fields);
  }
  return interfaces;
}

function mapBloodType(type) {
  if (type.startsWith('Option<') && type.endsWith('>')) {
    return `${mapBloodType(type.slice('Option<'.length, -1))} | null`;
  }
  if (type.startsWith('Vec<') && type.endsWith('>')) {
    return `${mapBloodType(type.slice('Vec<'.length, -1))}[]`;
  }
  const unqualified = type.split('.').at(-1);
  if (unqualified === 'str') return 'string';
  if (unqualified === 'bool') return 'boolean';
  if (['u8', 'u16', 'u32', 'u64', 'usize', 'i8', 'i16', 'i32', 'i64', 'isize', 'f32', 'f64'].includes(unqualified)) {
    return 'number';
  }
  return unqualified;
}

const responseShapes = [
  'HealthResponse',
  'IngestResponse',
  'BatchTracesResponse',
  'ProjectsListResponse',
  'SessionsListResponse',
  'TracesListResponse',
  'EventsListResponse',
  'DeleteSessionResponse',
  'ProjectSummary',
  'SessionSummary',
  'TraceSummary',
  'SpanRecord',
  'EventRecord',
  'TraceDetail',
  'SessionDetail',
  'OverviewMetrics',
  'RepeatedCommand',
  'FailureCategoryCount',
  'SessionAnomalies',
  'LatencySummary',
  'SessionIntelligence',
  'CostEstimate',
  'SessionComparison',
];

const bloodStructs = parseBloodStructs(
  readBloodSources(path.join(rootDir, 'crates/agenttrace-core/src')),
);
const tsInterfaces = parseTypeScriptInterfaces(dashboardTypes);

for (const shape of responseShapes) {
  assert.equal(bloodStructs.has(shape), true, `Missing Blood response struct: ${shape}`);
  assert.equal(tsInterfaces.has(shape), true, `Missing TypeScript response interface: ${shape}`);
  assert.deepEqual(
    tsInterfaces.get(shape),
    bloodStructs.get(shape),
    `Response shape drift for ${shape}: TypeScript ${JSON.stringify(tsInterfaces.get(shape))} != Blood ${JSON.stringify(bloodStructs.get(shape))}`,
  );
}

for (const wrapper of [
  'ProjectsListResponse',
  'SessionsListResponse',
  'TracesListResponse',
  'EventsListResponse',
  'DeleteSessionResponse',
]) {
  assert.equal(
    dashboardApi.includes(wrapper),
    true,
    `Dashboard API client does not use response wrapper type: ${wrapper}`,
  );
}

console.log(
  `API contract check passed: ${serverRoutes.length} routes and ${responseShapes.length} response shapes verified across Blood, rest-api.md, api.ts, and trace.ts.`,
);
