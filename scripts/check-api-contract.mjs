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

// Extract routes from b.add(http.Method.X, "/v1/...", id)
const routeRegex = /b\.add\(http\.Method\.([A-Za-z]+),\s*"(\/v1\/[^"]+)",\s*\d+\)/g;
const serverRoutes = [];
for (const m of serverBlood.matchAll(routeRegex)) {
  serverRoutes.push({ method: m[1].toUpperCase(), path: m[2] });
}

assert.equal(serverRoutes.length, 16, `Expected 16 routes in server.blood, found ${serverRoutes.length}`);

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

console.log(`API contract check passed: ${serverRoutes.length} routes verified across server.blood, rest-api.md, and api.ts.`);
