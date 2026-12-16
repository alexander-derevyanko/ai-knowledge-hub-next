---
name: project-verification
description: 'Choose, run, troubleshoot, and report scoped AI Knowledge Hub application checks: frontend and backend lint, typecheck, build, backend unit and HTTP integration tests, and verification result reuse. Use for application verification, not documentation-only formatting checks.'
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

Run relevant checks for both applications when changes affect their integration.

Run all listed commands for the affected applications when full application verification is requested. Do not present targeted verification as full application verification.

For frontend UI changes, identify relevant manual regression scenarios.

Do not run unrelated application checks for documentation-only changes.

For documentation-only changes, follow the scoped formatting and diff checks required before pushing by the root instructions and Git workflow. Run other formatting checks when explicitly requested.

## Reuse and Invalidation

Record reusable results with the baseline commit, relevant working-tree changes, exact command and scope, outcome, and material assumptions about environment, dependency installation, and configuration. Include the time of the check when external services, tool versions, or other time-sensitive inputs matter.

Reuse a successful result only when its scope matches and the inputs it exercised remain applicable. Compare the current commit and relevant uncommitted changes with the recorded state. Invalidate and rerun only affected checks when relevant source or tests, dependencies or lockfiles, environment, configuration, toolchain, or required external findings have changed or become stale. A clean diff or matching commit alone does not establish validity if those assumptions differ.

Prior local results never replace required CI checks or human review. Do not reuse failed results as evidence of success; preserve diagnostics and rerun after relevant corrections.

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
