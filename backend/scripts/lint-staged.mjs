import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const backendDir = fileURLToPath(new URL('..', import.meta.url));
const result = spawnSync('node_modules/.bin/oxlint', ['--type-aware', ...process.argv.slice(2)], {
  cwd: backendDir,
  stdio: 'inherit',
});

if (result.error) {
  console.error(result.error);
}
process.exit(result.status ?? 1);
