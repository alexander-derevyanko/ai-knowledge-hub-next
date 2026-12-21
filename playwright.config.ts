import { defineConfig, devices } from '@playwright/test';

if (!process.env.PLAYWRIGHT_BASE_URL || !process.env.AKH_BROWSER_ENDPOINT) {
  throw new Error('Run the browser suite through npm run test:frontend:e2e');
}

export default defineConfig({
  testDir: './test/frontend',
  globalSetup: './test/frontend/global-setup.mjs',
  testMatch: '*.spec.ts',
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.PLAYWRIGHT_BASE_URL,
    connectOptions: { wsEndpoint: process.env.AKH_BROWSER_ENDPOINT },
  },
});
