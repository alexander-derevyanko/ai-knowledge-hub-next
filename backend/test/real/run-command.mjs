import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

function signalGroup(pid, signal) {
  if (!pid) return false;
  try {
    process.kill(-pid, signal);
    return true;
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
    return false;
  }
}

export async function runCommand(executable, args, { cwd, env, capture, timeout, signal }) {
  signal?.throwIfAborted();
  const child = spawn(executable, args, {
    cwd,
    env,
    detached: true,
    stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'],
  });
  let output = '';
  let failure;
  let forceKill;
  let closed = false;
  child.once('close', () => {
    closed = true;
  });
  child.stdout?.setEncoding('utf8').on('data', (chunk) => {
    output += chunk;
  });

  const terminateGroup = () => {
    if (signalGroup(child.pid, 'SIGTERM')) {
      forceKill ??= setTimeout(() => signalGroup(child.pid, 'SIGKILL'), 1000);
    }
  };
  const abort = () => {
    failure ||= signal.reason;
    terminateGroup();
  };
  const deadline = setTimeout(() => {
    failure ||= new Error(`${executable} timed out after ${timeout} ms`);
    signalGroup(child.pid, 'SIGKILL');
  }, timeout);
  signal?.addEventListener('abort', abort, { once: true });

  try {
    const [code, exitSignal] = await new Promise((done) => {
      child.once('error', (error) => {
        failure ||= error;
        done([null, null]);
      });
      child.once('exit', (code, exitSignal) => done([code, exitSignal]));
    });
    clearTimeout(deadline);

    // Workers can hold the leader's stdio open after it exits.
    terminateGroup();
    const reapDeadline = performance.now() + 2000;
    while (!closed || signalGroup(child.pid, 0)) {
      if (performance.now() >= reapDeadline) break;
      await delay(25);
    }
    if (!closed || signalGroup(child.pid, 0)) {
      throw Object.assign(new Error(`${executable} did not finish process or stdio cleanup`), {
        cause: failure,
        exitCode: code || 1,
      });
    }
    if (failure) throw failure;
    if (code !== 0) {
      throw Object.assign(new Error(`${executable} failed (${exitSignal ?? code})`), {
        exitCode: code ?? 1,
      });
    }
    return output.trim();
  } finally {
    clearTimeout(deadline);
    clearTimeout(forceKill);
    signal?.removeEventListener('abort', abort);
    child.stdout?.destroy();
  }
}
