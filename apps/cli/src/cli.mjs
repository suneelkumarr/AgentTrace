#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function buildCoreInvocation(args, platform = process.platform) {
  const safeArgs = args.length > 0 ? args : ['--help'];
  if (platform === 'win32') {
    const escaped = safeArgs.map((a) => `'${String(a).replace(/'/g, "'\\''")}'`).join(' ');
    return {
      command: 'wsl',
      args: [
        '-d',
        'Ubuntu-24.04',
        '-u',
        'root',
        '--',
        'bash',
        '-lc',
        `cd /mnt/d/AgentTrace/crates/agenttrace-core && blood run -- ${escaped}`,
      ],
    };
  }
  return {
    command: 'agenttrace-core',
    args: safeArgs,
  };
}

export function runCli(args = process.argv.slice(2)) {
  const inv = buildCoreInvocation(args);
  const res = spawnSync(inv.command, inv.args, { stdio: 'inherit' });
  return res.status ?? 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = runCli();
}
