---
name: project-verification
description: Verify changes in AI Knowledge Hub using existing frontend and backend lint, typecheck, test, and build commands. Use when validating code changes, investigating verification failures, or performing pre-commit checks.
---

# Project Verification

## Determine Scope

- Follow the applicable `AGENTS.md` instructions.
- Inspect the task scope, changed files, and affected application behavior.
- Determine whether verification concerns the frontend, backend, or both.
- Inspect relevant npm scripts and configuration before running checks.

## Verification Strategy

Use targeted checks during development and sufficient verification before reporting task completion.

Select checks based on the affected behavior:

- Runtime code changes: lint and typecheck.
- Backend behavior changes: relevant unit tests.
- Backend HTTP behavior, authentication, authorization, or API contract changes: relevant HTTP integration tests.
- Build-sensitive changes, such as routing, rendering, server/client boundaries, build configuration, dependencies, or code generation: build.

Do not run builds by default. Run them when changes introduce build-specific risks, full verification is requested, or preparing a release.

Reuse successful verification results when no relevant changes have been made since the checks were executed.

Run relevant checks for both applications when changes affect their integration.

Run all listed commands for the affected applications when full application verification is requested. Do not present targeted verification as full application verification.

For frontend UI changes, identify relevant manual regression scenarios.

Do not run unrelated application checks for documentation-only changes.

Formatting checks are outside the default verification workflow. Run them when explicitly requested.

## Frontend Commands

Run from the repository root.

```bash
npm run --silent lint
npm run --silent typecheck -- --pretty false
npm run --silent build
```

The frontend currently has no automated test suite.

## Backend Commands

Run from `backend/`.

```bash
npm run --silent lint
npm run --silent typecheck -- --pretty false
npm run --silent test -- --reporter=dot
npm run --silent test:e2e -- --reporter=dot
npm run --silent build
```

For targeted test runs, pass the relevant test file or filter to the existing test script.

Preserve type-aware linting and the Prisma Client generation lifecycle during builds.

Treat `test` as unit tests and `test:e2e` as HTTP integration tests, not full end-to-end tests against real infrastructure.

## Output and Failure Handling

- Preserve meaningful diagnostics, warnings, stderr, and command exit codes.
- Treat exit code `0` as successful and any nonzero exit code as unsuccessful.
- Do not use lint `--quiet`, Vitest `--silent`, or output-filtering pipelines.
- Do not suppress expected NestJS error logs from negative HTTP integration tests.
- Investigate failures within the approved task scope and rerun affected checks after corrections.
- Report missing prerequisites or permission restrictions as blockers rather than bypassing them.

## Report Results

Provide a concise verification summary containing:

- Affected application scope.
- Executed checks and their results.
- Failed checks and relevant diagnostics.
- Checks not run and the reasons.
- Remaining manual verification requirements, if applicable.

Distinguish targeted test results from full-suite results.
