# Backend real-provider tests

From `backend/`, run `npm run prisma:generate` after installing dependencies, then run `npm run test:real`. Docker with Compose and Node.js are required. The command starts only PostgreSQL and Redis, applies existing migrations, runs a separate one-worker host suite, and removes its containers, volumes, network and temporary uploads. Existing `npm test` and `npm run test:e2e` remain independent and use test doubles.

Use a local Docker context backed by a Unix socket. Each run uses a random Compose project, Docker-assigned loopback ports, disposable credentials and a temporary upload directory. Invoke Vitest through the runner so it can provision and verify the test resources. The suite creates its own fixtures.

Run `node --test test/real/run-command.test.mjs` from `backend/` to verify the runner's process handling.

If startup, migration, or tests fail, preserve the output and exit code. The runner checks for remaining Docker resources and temporary files after cleanup, including on SIGINT/SIGTERM. If cleanup is incomplete, use the reported project, resource IDs, and directory to identify what remains. An abrupt termination such as SIGKILL or a Docker daemon failure can leave resources behind.

# Frontend browser tests

Install Chromium once with `npx playwright install chromium` and generate Prisma Client with `npm run prisma:generate` from `backend/`. From the repository root, run `npm run test:frontend:e2e`. Docker with Compose, Node.js, and installed frontend and backend dependencies are required. The runner provisions disposable PostgreSQL, Redis, uploads, and loopback-only application servers, applies migrations, runs Chromium, and checks cleanup. It uses the same local Docker socket requirement and cleanup safeguards described above.

The independent GitHub Actions **Integration** job runs the process-runner regression tests, backend real-provider suite, and frontend browser suite using these existing isolated runners. It installs Chromium and its system dependencies on the CI runner.
