import { execFile } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

export const OWNER_LABEL = 'akh.test.owner';
export const PROJECT_LABEL = 'com.docker.compose.project';
export const SERVICES = [
  { name: 'postgres', target: '/var/lib/postgresql/data', port: 5432 },
  { name: 'redis', target: '/data', port: 6379 },
];

const exec = promisify(execFile);
const volumeName = (project, service) => `${project}_${service}_data`;

export function verifyVolume(volume, { project, owner }, service) {
  if (
    volume.Name !== volumeName(project, service) ||
    volume.Labels?.[PROJECT_LABEL] !== project ||
    volume.Labels?.[OWNER_LABEL] !== owner ||
    volume.Driver !== 'local' ||
    Object.keys(volume.Options ?? {}).length !== 0
  ) {
    throw new Error(`Refusing unverified ${service} volume ${volume.Name}`);
  }
}

export async function inspectServices(docker, context) {
  const { project, owner, ids } = context;
  const containers = [];
  for (const [index, { name, target }] of SERVICES.entries()) {
    const id = ids[index];
    if (!/^[a-f0-9]{64}$/.test(id)) {
      throw new Error(`Invalid ${name} container ID`);
    }
    const [container] = JSON.parse(await docker(['container', 'inspect', id]));
    const labels = container.Config.Labels;
    const [mount] = container.Mounts;
    if (
      container.Id !== id ||
      labels[PROJECT_LABEL] !== project ||
      labels[OWNER_LABEL] !== owner ||
      labels['com.docker.compose.service'] !== name ||
      container.Mounts.length !== 1 ||
      mount.Type !== 'volume' ||
      mount.Name !== volumeName(project, name) ||
      mount.Destination !== target ||
      !mount.RW
    ) {
      throw new Error(`Refusing unverified ${name} container or data mount`);
    }
    const [volume] = JSON.parse(await docker(['volume', 'inspect', mount.Name]));
    verifyVolume(volume, context, name);
    if (mount.Source !== volume.Mountpoint) {
      throw new Error(`Unexpected ${name} mount source`);
    }
    containers.push(container);
  }
  return containers;
}

export function serviceUrls(containers, password) {
  const ports = containers.map((container, index) => {
    const { name, port } = SERVICES[index];
    const bindings = container.NetworkSettings.Ports[`${port}/tcp`];
    if (
      container.State.Health?.Status !== 'healthy' ||
      bindings?.length !== 1 ||
      bindings[0].HostIp !== '127.0.0.1' ||
      !/^[1-9]\d{0,4}$/.test(bindings[0].HostPort) ||
      Number(bindings[0].HostPort) > 65535
    ) {
      throw new Error(`Unverified ${name} health or loopback port`);
    }
    return bindings[0].HostPort;
  });
  return {
    DATABASE_URL: `postgresql://akh_test:${password}@127.0.0.1:${ports[0]}/akh_test`,
    REDIS_URL: `redis://127.0.0.1:${ports[1]}`,
  };
}

// Vitest runs this setup before it imports AppModule.
export async function validateIsolation() {
  try {
    const { AKH_TEST_CONTEXT: file, UPLOADS_DIR: uploads } = process.env;
    if (!file || realpathSync(file) !== file) {
      throw new Error('Missing runner context');
    }
    const context = JSON.parse(readFileSync(file, 'utf8'));
    const { project, owner, dir, pid, endpoint, password } = context;
    if (
      !/^akh-test-[a-f0-9]{32}$/.test(project) ||
      !/^[a-f0-9]{32}$/.test(owner) ||
      !/^[a-f0-9]{32}$/.test(password) ||
      !/^unix:\/\/\/[^?#\r\n]+$/.test(endpoint) ||
      dir !== dirname(file) ||
      dirname(dir) !== realpathSync(tmpdir()) ||
      !dir.startsWith(join(realpathSync(tmpdir()), 'akh-test-')) ||
      !Number.isInteger(pid) ||
      pid <= 1 ||
      process.env.NODE_ENV !== 'test' ||
      uploads !== join(dir, 'uploads') ||
      realpathSync(uploads) !== uploads ||
      process.cwd() !== join(dir, 'work')
    ) {
      throw new Error('Invalid runner context');
    }
    process.kill(pid, 0);
    const docker = async (args) => {
      const { stdout } = await exec('docker', ['--host', endpoint, ...args], {
        timeout: 10000,
        killSignal: 'SIGKILL',
      });
      return stdout;
    };
    const urls = serviceUrls(await inspectServices(docker, context), password);
    if (Object.entries(urls).some(([key, value]) => process.env[key] !== value)) {
      throw new Error('Provider URLs do not match the verified containers');
    }
  } catch (error) {
    throw new Error('Refusing to use unverified isolated test resources', { cause: error });
  }
}
