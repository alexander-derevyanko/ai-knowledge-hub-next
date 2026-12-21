import { rejects } from 'node:assert/strict';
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
