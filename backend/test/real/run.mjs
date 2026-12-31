import { randomBytes } from 'node:crypto';
import {
  lstatSync,
  mkdtempSync,
  mkdirSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { runCommand } from './run-command.mjs';
import {
  inspectServices,
  OWNER_LABEL,
  PROJECT_LABEL,
  SERVICES,
  serviceUrls,
  verifyVolume,
} from './validate-isolation.mjs';

const backend = resolve(import.meta.dirname, '../..');
const root = dirname(backend);
const project = `akh-test-${randomBytes(16).toString('hex')}`;
const owner = randomBytes(16).toString('hex');
const password = randomBytes(16).toString('hex');
const volumes = SERVICES.map(({ name }) => `${project}_${name}_data`);
const context = { project, owner, password, pid: process.pid };

const env = {
  ...process.env,
  AKH_TEST_PROJECT: project,
  AKH_TEST_OWNER: owner,
  POSTGRES_USER: 'akh_test',
  POSTGRES_PASSWORD: password,
  POSTGRES_DB: 'akh_test',
};
for (const key of Object.keys(env)) {
  if (key.startsWith('COMPOSE_')) {
    delete env[key];
  }
}
for (const key of ['DOCKER_CONTEXT', 'DOCKER_HOST', 'DOCKER_TLS', 'DOCKER_TLS_VERIFY']) {
  delete env[key];
}

const cancellation = new AbortController();
const frontendMode = process.argv[2] === '--frontend';
let interrupted = 0;
for (const [signal, code] of [
  ['SIGINT', 130],
  ['SIGTERM', 143],
]) {
  process.on(signal, () => {
    interrupted ||= code;
    const reason = new Error(`Interrupted by ${signal}`);
    if (frontendMode) {
      reason.exitCode = code;
    }
    cancellation.abort(reason);
  });
}

function run(
  command,
  args,
  {
    cwd = backend,
    capture = false,
    timeout = 120000,
    cleanup = false,
    env: commandEnv = env,
    gracefulShutdown,
  } = {},
) {
  return runCommand(command, args, {
    cwd,
    env: commandEnv,
    capture,
    timeout,
    gracefulShutdown,
    signal: cleanup ? undefined : cancellation.signal,
  });
}

async function localEndpoint() {
  const selectedContext = process.env.DOCKER_CONTEXT;
  const host =
    !selectedContext && process.env.DOCKER_HOST
      ? process.env.DOCKER_HOST
      : JSON.parse(
          await run(
            'docker',
            [
              'context',
              'inspect',
              ...(selectedContext ? [selectedContext] : []),
              '--format',
              '{{json .Endpoints.docker.Host}}',
            ],
            { capture: true, timeout: 10000 },
          ),
        );
  const socket = /^unix:\/\/(\/[^?#\r\n]+)$/.exec(host)?.[1];
  if (!socket) {
    throw new Error('Real-provider tests require a local Docker Unix socket');
  }
  const path = realpathSync(socket);
  if (!statSync(path).isSocket()) {
    throw new Error('Docker endpoint is not a Unix socket');
  }
  return `unix://${path}`;
}

const docker = (args, options) =>
  run('docker', ['--host', context.endpoint, ...args], {
    capture: true,
    timeout: 10000,
    ...options,
  });

/** @type {[string, string[]][]} */
const resourceLists = [
  ['container', ['container', 'ls', '-aq', '--no-trunc']],
  ['network', ['network', 'ls', '-q', '--no-trunc']],
  ['volume', ['volume', 'ls', '-q']],
];

async function listResources(args, cleanup = false) {
  const list = await docker([...args, '--filter', `label=${PROJECT_LABEL}=${project}`], {
    cleanup,
  });
  return list ? list.split('\n') : [];
}

async function removeOwned(kind, id) {
  const [resource] = JSON.parse(await docker([kind, 'inspect', id], { cleanup: true }));
  const labels = kind === 'container' ? resource.Config.Labels : resource.Labels;
  if (labels?.[PROJECT_LABEL] !== project || labels[OWNER_LABEL] !== owner) {
    throw new Error(`Refusing to remove unverified ${kind} ${id}`);
  }
  if (kind === 'volume') {
    const service = SERVICES[volumes.indexOf(id)]?.name;
    if (!service) {
      throw new Error(`Refusing to remove unexpected volume ${id}`);
    }
    verifyVolume(resource, context, service);
  } else if (resource.Id !== id) {
    throw new Error(`Unexpected ${kind} ID during cleanup: ${id}`);
  }
  await docker([kind, 'rm', ...(kind === 'container' ? ['--force'] : []), id], { cleanup: true });
}

let result = 0;
let provisioning = false;
let directoryIdentity;

function cleanupFailure(error) {
  console.error(error);
  result ||= 1;
}

function removeTempDirectory(dir, original) {
  const current = lstatSync(dir, { throwIfNoEntry: false });
  if (!current) {
    return;
  }
  if (!current.isDirectory() || current.dev !== original?.dev || current.ino !== original?.ino) {
    throw new Error(`Refusing to remove a replaced temporary directory: ${dir}`);
  }
  rmSync(dir, { recursive: true });
}

try {
  context.endpoint = await localEndpoint();
  const tempRoot = realpathSync(tmpdir());
  context.dir = mkdtempSync(join(tempRoot, 'akh-test-'));
  directoryIdentity = lstatSync(context.dir);
  const uploads = join(context.dir, 'uploads');
  const work = join(context.dir, 'work');
  mkdirSync(uploads);
  mkdirSync(work);
  console.log(`Isolated test project: ${project}; temporary directory: ${context.dir}`);

  for (const [, args] of resourceLists) {
    if ((await listResources(args)).length) {
      throw new Error('Refusing an existing Compose project');
    }
  }
  for (const [kind, names] of [
    ['volume', volumes],
    ['network', [`${project}_default`]],
  ]) {
    const existing = await docker([kind, 'ls', '--format', '{{.Name}}']);
    if (existing.split('\n').some((name) => names.includes(name))) {
      throw new Error(`Refusing an existing test ${kind} name`);
    }
  }

  provisioning = true;
  for (const [index, name] of volumes.entries()) {
    await docker([
      'volume',
      'create',
      '--driver',
      'local',
      '--label',
      `${PROJECT_LABEL}=${project}`,
      '--label',
      `${OWNER_LABEL}=${owner}`,
      name,
    ]);
    // Docker can return an existing volume from create. Check ownership before attaching it.
    const [volume] = JSON.parse(await docker(['volume', 'inspect', name]));
    verifyVolume(volume, context, SERVICES[index].name);
  }

  const compose = [
    'compose',
    '--env-file',
    '/dev/null',
    '-p',
    project,
    '-f',
    join(root, 'docker-compose.test.yml'),
  ];
  await docker([...compose, 'create', '--no-recreate'], { capture: false, timeout: 120000 });
  context.ids = [];
  for (const { name } of SERVICES) {
    context.ids.push(await docker([...compose, 'ps', '--all', '--quiet', name]));
  }
  // Start only the inspected containers, with verified data mounts already attached.
  const created = await inspectServices(docker, context);
  if (created.some(({ State }) => State.Status !== 'created')) {
    throw new Error('Expected newly created test containers before startup');
  }
  await docker(['container', 'start', ...context.ids], { timeout: 30000 });

  const readyDeadline = Date.now() + 90000;
  for (;;) {
    const containers = JSON.parse(await docker(['container', 'inspect', ...context.ids]));
    if (containers.every(({ State }) => State.Health?.Status === 'healthy')) {
      break;
    }
    if (
      Date.now() >= readyDeadline ||
      containers.some(({ State }) => !State.Running || State.Health?.Status === 'unhealthy')
    ) {
      throw new Error(
        `Test services did not become healthy: ${JSON.stringify(
          containers.map(({ Name, State }) => ({
            name: Name,
            state: State.Status,
            health: State.Health,
          })),
        )}`,
      );
    }
    await delay(500, undefined, { signal: cancellation.signal });
  }

  Object.assign(env, {
    ...serviceUrls(await inspectServices(docker, context), password),
    NODE_ENV: 'test',
    UPLOADS_DIR: uploads,
    AKH_TEST_CONTEXT: join(context.dir, 'context.json'),
  });
  writeFileSync(env.AKH_TEST_CONTEXT, JSON.stringify(context), { mode: 0o600, flag: 'wx' });
  await run(
    join(backend, 'node_modules/.bin/prisma'),
    ['migrate', 'deploy', '--config', join(backend, 'prisma7.config.ts')],
    { cwd: work },
  );
  if (frontendMode) {
    const { runFrontend } = await import('../../../test/frontend/lifecycle.mjs');
    await runFrontend({ root, backend, context, env, run, cancellation });
  } else {
    await run(
      join(backend, 'node_modules/.bin/vitest'),
      ['run', '--root', backend, '--config', join(backend, 'vitest.config.real.ts')],
      { cwd: work },
    );
  }
} catch (error) {
  console.error(error);
  result = error.exitCode || 1;
} finally {
  if (provisioning) {
    for (const [kind, args] of resourceLists) {
      try {
        for (const id of await listResources(args, true)) {
          try {
            await removeOwned(kind, id);
          } catch (error) {
            cleanupFailure(error);
          }
        }
      } catch (error) {
        cleanupFailure(error);
      }
    }
    for (const [kind, args] of resourceLists) {
      try {
        const remaining = await listResources(args, true);
        if (remaining.length) {
          cleanupFailure(`Remaining ${kind} resources for ${project}: ${remaining.join(', ')}`);
        }
      } catch (error) {
        cleanupFailure(
          new Error(`Could not check remaining ${kind} resources for ${project}`, { cause: error }),
        );
      }
    }
  }
  if (context.dir) {
    try {
      removeTempDirectory(context.dir, directoryIdentity);
    } catch (error) {
      cleanupFailure(error);
    }
    try {
      if (lstatSync(context.dir, { throwIfNoEntry: false })) {
        cleanupFailure(`Temporary resources remain at ${context.dir}`);
      }
    } catch (error) {
      cleanupFailure(
        new Error(`Could not check temporary resources at ${context.dir}`, { cause: error }),
      );
    }
  }
}
process.exitCode = frontendMode ? result || interrupted : interrupted || result;
