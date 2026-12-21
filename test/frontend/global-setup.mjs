import { readFileSync } from 'node:fs';
import { validateIsolation } from '../../backend/test/real/validate-isolation.mjs';

export default async function globalSetup() {
  await validateIsolation();
  const context = JSON.parse(readFileSync(process.env.AKH_TEST_CONTEXT, 'utf8'));
  if (
    !Number.isInteger(context.frontendPort) ||
    process.env.PLAYWRIGHT_BASE_URL !== `http://127.0.0.1:${context.frontendPort}`
  ) {
    throw new Error('Refusing an unverified frontend endpoint');
  }
  if (
    !Number.isInteger(context.browserPort) ||
    new URL(process.env.AKH_BROWSER_ENDPOINT).origin !== `ws://127.0.0.1:${context.browserPort}`
  ) {
    throw new Error('Refusing an unverified browser endpoint');
  }
}
