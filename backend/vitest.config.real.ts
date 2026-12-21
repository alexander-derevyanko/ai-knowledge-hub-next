import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    include: ['test/real/**/*.real-test.ts'],
    setupFiles: ['test/real/setup.ts'],
    maxWorkers: 1,
    fileParallelism: false,
  },
});
