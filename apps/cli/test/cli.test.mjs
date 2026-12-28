import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCoreInvocation } from '../src/cli.mjs';

describe('AgentTrace CLI wrapper', () => {
  it('builds WSL2 invocation on win32 and direct binary on linux', () => {
    const winInv = buildCoreInvocation(['overview', '--db', 'agenttrace.db'], 'win32');
    assert.equal(winInv.command, 'wsl');
    assert.equal(winInv.args.includes('Ubuntu-24.04'), true);

    const linuxInv = buildCoreInvocation(['overview'], 'linux');
    assert.equal(linuxInv.command, 'agenttrace-core');
    assert.deepEqual(linuxInv.args, ['overview']);
  });

  it('defaults empty args to --help', () => {
    const linuxInv = buildCoreInvocation([], 'linux');
    assert.deepEqual(linuxInv.args, ['--help']);
  });
});
