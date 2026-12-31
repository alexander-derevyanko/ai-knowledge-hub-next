import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { closeBrowser, launchBrowser } from './browser.mjs';

export async function runFrontend({ root, backend, context, env, run, cancellation }) {
  const signal = cancellation.signal;
  const isolatedEnv = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    TMPDIR: process.env.TMPDIR,
    NODE_ENV: 'test',
    DATABASE_URL: env.DATABASE_URL,
    REDIS_URL: env.REDIS_URL,
    UPLOADS_DIR: env.UPLOADS_DIR,
    AKH_TEST_CONTEXT: env.AKH_TEST_CONTEXT,
  };
  let stopping = false;
  const work = join(context.dir, 'work');
  const compiled = join(context.dir, 'compiled');
  const frontend = join(context.dir, 'frontend');
  const browserDirectory = join(context.dir, 'browser');
  mkdirSync(compiled);
  mkdirSync(frontend);
  writeFileSync(join(compiled, 'package.json'), '{"type":"module"}');
  symlinkSync(join(backend, 'node_modules'), join(compiled, 'node_modules'));
  for (const name of ['src', 'public', 'package.json', 'tsconfig.json', 'next.config.ts']) {
    cpSync(join(root, name), join(frontend, name), { recursive: true });
  }
  symlinkSync(join(root, 'node_modules'), join(frontend, 'node_modules'));
  await run(
    join(backend, 'node_modules/.bin/tsc'),
    ['-p', join(backend, 'tsconfig.build.json'), '--outDir', compiled, '--incremental', 'false'],
    { cwd: work, env: isolatedEnv },
  );

  const children = [];
  const ports = [];
  const inheritedEnv = process.env;
  const inheritedTempDir = inheritedEnv.TMPDIR;
  let browser;
  let primaryFailure;
  const start = async (script, extraEnv) => {
    signal.throwIfAborted();
    const child = spawn(process.execPath, [join(root, script)], {
      cwd: work,
      env: { ...isolatedEnv, ...extraEnv },
      detached: true,
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    });
    children.push(child);
    child.once('exit', (code, exitSignal) => {
      if (!stopping) {
        cancellation.abort(new Error(`${script} exited unexpectedly: ${exitSignal ?? code}`));
      }
    });
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => finish(new Error(`${script} startup timed out`)), 120000);
      const abort = () => finish(signal.reason);
      const finish = (error, value) => {
        clearTimeout(timer);
        signal.removeEventListener('abort', abort);
        child.removeListener('message', message);
        child.removeListener('exit', exit);
        child.removeListener('error', finish);
        if (error) {
          reject(error);
        } else {
          resolve(value);
        }
      };
      const message = (value) =>
        Number.isInteger(value?.port) && value.port > 0 && finish(null, value.port);
      const exit = (code, exitSignal) =>
        finish(new Error(`${script} exited during startup: ${exitSignal ?? code}`));
      child.once('error', finish);
      child.once('exit', exit);
      child.on('message', message);
      signal.addEventListener('abort', abort, { once: true });
    });
    ports.push(port);
    return port;
  };
  try {
    const backendPort = await start('test/frontend/backend.mjs', {
      AKH_COMPILED_BACKEND: compiled,
    });
    const health = await fetch(`http://127.0.0.1:${backendPort}/api/health/ready`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    });
    if (!health.ok) {
      throw new Error(`Backend readiness failed: ${health.status}`);
    }
    const frontendPort = await start('test/frontend/server.mjs', {
      AKH_FRONTEND_DIR: frontend,
      BACKEND_API_URL: `http://127.0.0.1:${backendPort}/api`,
      NODE_ENV: 'development',
    });
    const response = await fetch(`http://127.0.0.1:${frontendPort}/api/documents`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]),
    });
    if (response.status !== 401) {
      throw new Error(`Frontend readiness failed: ${response.status}`);
    }
    signal.throwIfAborted();
    // os.tmpdir() uses the native environment on macOS, while Playwright reads process.env.
    inheritedEnv.TMPDIR = browserDirectory;
    process.env = { PATH: isolatedEnv.PATH, HOME: isolatedEnv.HOME, TMPDIR: browserDirectory };
    browser = await launchBrowser(browserDirectory);
    const browserEndpoint = browser.wsEndpoint();
    const browserPort = Number(new URL(browserEndpoint).port);
    ports.push(browserPort);
    context.frontendPort = frontendPort;
    context.browserPort = browserPort;
    writeFileSync(env.AKH_TEST_CONTEXT, JSON.stringify(context), { mode: 0o600 });
    await run(
      join(root, 'node_modules/.bin/playwright'),
      [
        'test',
        '--config',
        join(root, 'playwright.config.ts'),
        '--output',
        join(context.dir, 'results'),
      ],
      {
        cwd: work,
        timeout: 180000,
        gracefulShutdown: { signal: 'SIGINT', timeout: 5000 },
        env: {
          ...isolatedEnv,
          PLAYWRIGHT_BASE_URL: `http://127.0.0.1:${frontendPort}`,
          AKH_BROWSER_ENDPOINT: browserEndpoint,
        },
      },
    );
  } catch (error) {
    primaryFailure = error;
    throw error;
  } finally {
    stopping = true;
    const errors = [];
    try {
      await closeBrowser(browser, browserDirectory);
    } catch (error) {
      errors.push(error);
    } finally {
      process.env = inheritedEnv;
      if (inheritedTempDir === undefined) {
        delete process.env.TMPDIR;
      } else {
        process.env.TMPDIR = inheritedTempDir;
      }
    }
    for (const child of children.reverse()) {
      if (!child.pid) {
        continue;
      }
      try {
        const kill = (sig) => {
          try {
            process.kill(-child.pid, sig);
            return true;
          } catch (error) {
            if (error.code === 'ESRCH') {
              return false;
            }
            if (error.code === 'EPERM' && sig === 0) {
              return true;
            }
            throw error;
          }
        };
        kill('SIGTERM');
        const deadline = Date.now() + 2000;
        while (kill(0) && Date.now() < deadline) {
          await delay(25);
        }
        if (kill(0)) {
          kill('SIGKILL');
        }
        const finalDeadline = Date.now() + 3000;
        while (kill(0) && Date.now() < finalDeadline) {
          await delay(25);
        }
        if (kill(0)) {
          throw new Error(`Process group ${child.pid} survived cleanup`);
        }
      } catch (error) {
        errors.push(new Error(`Process group ${child.pid} cleanup failed`, { cause: error }));
      }
    }
    for (const port of ports) {
      try {
        await new Promise((resolve, reject) => {
          const server = createServer();
          server.once('error', reject);
          server.listen(port, '127.0.0.1', () => server.close(resolve));
        });
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length) {
      const cleanupError = new AggregateError(errors, 'Application cleanup failed');
      if (primaryFailure) {
        console.error(cleanupError);
      } else {
        throw cleanupError;
      }
    } else {
      console.log('Application process groups terminated and ports released');
    }
  }
}
