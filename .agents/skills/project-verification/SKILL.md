---
name: project-verification
description: 'Choose, run, troubleshoot, and report scoped AI Knowledge Hub application checks, including browser and real-provider tests and verification result reuse. Use for application verification, not documentation-only formatting checks.'
---

# Project Verification

## Determine Scope

- Follow the applicable `AGENTS.md` instructions.
- Inspect the task scope, changed files, and affected application behavior.
- Determine whether verification concerns the frontend, backend, or both.
- Inspect relevant npm scripts and configuration before running checks.

## Verification Strategy

Use targeted checks during development and sufficient verification before reporting task completion. Choose coverage by affected behavior and risk, including failure paths and integration boundaries; workflow level does not waive mandatory checks. Avoid unnecessary local duplication of hosted CI while preserving mandatory local checks and test isolation. After a correction, rerun affected checks and revisit only review findings impacted by the correction unless new evidence warrants broader verification.

Select checks based on the affected behavior:

- Runtime code changes: lint and typecheck.
- Backend behavior changes: relevant unit tests.
- Backend HTTP behavior, authentication, authorization, or API contract changes: relevant HTTP integration tests.
- Build-sensitive changes, such as routing, rendering, server/client boundaries, build configuration, dependencies, or code generation: build.

Do not run builds by default. Run them when changes introduce build-specific risks, full verification is requested, or preparing a release.

Run relevant checks for both applications when changes affect their integration.

Run all listed commands for the affected applications when full application verification is requested. Do not present targeted verification as full application verification.

For frontend UI changes, use browser-driven verification of affected flows and relevant visual, responsive, keyboard, and accessibility behavior. Select viewports, states and input methods based on the changed behavior and its risks; include manual assistive-technology checks when the task or evidence requires them. Run the existing Playwright suite when its coverage is relevant, and exercise uncovered scenarios in a browser. Record what was checked, the environment, and any gaps or blockers; do not treat automated checks as complete visual or accessibility coverage.

Select real-provider tests when changes affect persistence, storage, service integration, or the isolated runners. See [testing guidance](../../../docs/TESTING.md) for setup, isolation, and cleanup. The Integration CI job runs both real-provider and browser suites; required CI checks remain independent of local selection.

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
npm run test:frontend:e2e
```

The browser suite uses Playwright Chromium and disposable real services. See [testing guidance](../../../docs/TESTING.md) for prerequisites and scope.

## Backend Commands

Run from `backend/`.

```bash
npm run --silent lint
npm run --silent typecheck -- --pretty false
npm run --silent test -- --reporter=dot
npm run --silent test:e2e -- --reporter=dot
npm run --silent build
npm run test:real
```

For targeted unit or HTTP integration runs, pass the relevant test file or filter to the corresponding test script. The real-provider runner runs its configured suite.

Preserve type-aware linting and the Prisma Client generation lifecycle during builds.

Treat `test` as unit tests and `test:e2e` as HTTP integration tests, not full end-to-end tests against real infrastructure.
`test:real` exercises real providers with isolated disposable resources; it is separate from those test-double suites.

## Output and Failure Handling

- Preserve meaningful diagnostics, warnings, stderr, and command exit codes.
- Treat exit code `0` as successful and any nonzero exit code as unsuccessful.
- Do not use lint `--quiet`, Vitest `--silent`, or output-filtering pipelines.
- Do not suppress expected NestJS error logs from negative HTTP integration tests.
- Diagnose failures before expanding verification; investigate within the approved task scope and rerun affected checks after corrections.
- Report missing prerequisites or permission restrictions as blockers rather than bypassing them.

## Report Results

Provide a concise verification summary containing:

- Affected application scope.
- Executed checks and their results.
- Failed checks and relevant diagnostics.
- Checks not run and the reasons.
- Remaining manual verification requirements, if applicable.

Distinguish targeted test results from full-suite results.
