import { rejects, throws } from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { runCommand } from './run-command.mjs';

test(
  'preserves the leader exit code when a worker inherits stdout',
  { timeout: 10000 },
  async () => {
    const leader = `
    const { spawn } = require('node:child_process');
    const worker = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], {
      stdio: 'inherit',
    });
    worker.once('spawn', () => process.exit(37));
  `;

    await rejects(
      runCommand(process.execPath, ['-e', leader], {
        capture: true,
        timeout: 2000,
      }),
      { exitCode: 37 },
    );
  },
);

test('force-stops a descendant that survives graceful shutdown', { timeout: 10000 }, async () => {
  const directory = mkdtempSync(join(tmpdir(), 'akh-run-command-'));
  const pidFile = join(directory, 'pid');
  const leader = `
    const { spawn } = require('node:child_process');
    const worker = spawn(process.execPath, ['-e', \`
      process.on('SIGINT', () => {});
      process.on('SIGTERM', () => {});
      require('node:fs').writeFileSync(process.argv[1], String(process.pid));
      setInterval(() => {}, 1000);
    \`, process.argv[1]], { stdio: 'ignore' });
    const poll = setInterval(() => {
      if (require('node:fs').existsSync(process.argv[1])) {
        clearInterval(poll);
        process.exit(37);
      }
    }, 10);
  `;
  try {
    await rejects(
      runCommand(process.execPath, ['-e', leader, pidFile], {
        capture: true,
        timeout: 3000,
        gracefulShutdown: { signal: 'SIGINT', timeout: 200 },
      }),
      { exitCode: 37 },
    );
    const pid = Number(readFileSync(pidFile, 'utf8'));
    throws(() => process.kill(pid, 0), { code: 'ESRCH' });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
