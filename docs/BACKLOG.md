# AI Knowledge Hub — Technical Backlog

This document tracks technical debt, architectural improvements, and engineering tasks that are intentionally deferred during incremental project development.

## 1. Streaming Document Upload

- **Priority:** High
- **Status:** Planned
- **Target:** Engineering Foundation — Block E
- **Purpose:** Educational and architectural improvement

The current upload implementation uses Multer memory storage. Uploaded files are buffered in memory before being written to local storage.

Although the current approach is sufficient for the development environment, streaming uploads must be implemented as part of the project's backend learning objectives, regardless of expected application load.

### Implementation scope

- [ ] Study streaming multipart/form-data parsing.
- [ ] Replace buffered multipart processing with streaming file handling.
- [ ] Extend the storage abstraction to support Node.js Readable streams.
- [ ] Implement streaming writes using Writable streams and pipeline.
- [ ] Understand and handle backpressure.
- [ ] Implement file content validation during streaming.
- [ ] Enforce upload size limits while receiving data.
- [ ] Handle stream errors and interrupted connections.
- [ ] Implement upload progress percentage in the frontend.
- [ ] Implement cancellation of active uploads.
- [ ] Propagate cancellation through Browser → Next.js BFF → NestJS → Storage.
- [ ] Remove partially written files after failed or cancelled uploads.
- [ ] Ensure consistency between PostgreSQL and file storage.
- [ ] Add unit, HTTP integration, and infrastructure integration tests.

### Acceptance criteria

- Files are not fully buffered in backend memory.
- Upload size limits remain enforced.
- File validation and tenant isolation remain intact.
- Upload progress is visible to the user.
- Active uploads can be cancelled.
- Failed and cancelled uploads do not leave incomplete files or invalid database records.
- Successful uploads remain compatible with existing download and deletion operations.

## 2. Restore SPA Navigation After Document Mutations

- **Priority:** Medium
- **Status:** Planned

Document deletion currently uses `window.location.replace('/documents')` to ensure that the documents list is initialized with fresh server data.

This is a temporary solution that bypasses Next.js client-side navigation.

### Implementation scope

- [ ] Review Next.js Router Cache behavior.
- [ ] Review Server Component data fetching after mutations.
- [ ] Understand how `router.refresh()` interacts with preserved Client Component state.
- [ ] Review initialization and synchronization of the `useDocuments` hook.
- [ ] Evaluate appropriate cache invalidation and revalidation strategies.
- [ ] Restore client-side navigation after successful document deletion.
- [ ] Verify consistency across document upload, deletion, and future update operations.
- [ ] Verify browser Back and Forward navigation.
- [ ] Avoid unnecessary duplicate network requests.

### Acceptance criteria

- Document mutations do not require a full browser reload.
- Deleted documents do not appear in the documents list.
- Uploaded and updated documents are reflected correctly.
- Navigation remains consistent with the Next.js App Router architecture.
- Client-side state does not become stale after server-side mutations.

## 3. Reliable File Cleanup and Data Consistency

- **Priority:** Medium
- **Status:** Planned
- **Target:** Week 7 — Background Jobs

PostgreSQL and file storage do not participate in a shared atomic transaction.

The current implementation uses compensating cleanup during document creation and a database-first strategy during document deletion.

Failed physical file deletion is logged, but automatic recovery is not implemented.

### Implementation scope

- [ ] Study reliable background job processing.
- [ ] Evaluate the Transactional Outbox pattern.
- [ ] Persist pending file cleanup operations.
- [ ] Implement automatic retries with backoff.
- [ ] Preserve idempotent storage deletion.
- [ ] Handle application crashes between database and storage operations.
- [ ] Implement orphaned file detection and reconciliation.
- [ ] Add operational logging and monitoring.
- [ ] Add failure and recovery tests.

### Acceptance criteria

- Failed cleanup operations can be recovered after application restarts.
- Repeated cleanup attempts are safe.
- Orphaned files can be detected and removed.
- Database and storage inconsistencies are observable and recoverable.

## 4. Regression Testing and Codex-Assisted Automation

- **Priority:** Medium
- **Status:** Planned
- **Target:** Engineering Foundation — Block D, with incremental improvements throughout subsequent milestones

A structured regression testing workflow should be introduced during the
Engineering Foundation milestone to improve repeatability, support parallel
frontend redesign, and enable Codex-assisted verification.

The initial scope focuses on critical application scenarios and a minimal
automated regression suite. Test coverage and infrastructure integration
will evolve incrementally throughout subsequent milestones.

### Implementation scope

- [ ] Create a dedicated `docs/testing/` directory.
- [ ] Document application prerequisites and test environment setup.
- [ ] Define reusable test accounts and test data.
- [ ] Define regression scenarios for authentication.
- [ ] Define regression scenarios for document listing and filtering.
- [ ] Define regression scenarios for upload, download, and deletion.
- [ ] Define authorization and tenant isolation scenarios.
- [ ] Define failure and recovery scenarios.
- [ ] Introduce integration tests against real PostgreSQL, Redis, and file storage.
- [ ] Introduce browser end-to-end testing, evaluating Playwright.
- [ ] Define a repeatable Codex-assisted test execution workflow.
- [ ] Document test results and known failures.
- [ ] Evaluate CI integration.

### Acceptance criteria

- Critical application scenarios are documented and repeatable.
- Automated tests can run against an isolated test environment.
- Codex can execute documented verification workflows.
- Test results clearly distinguish successful, failed, and unexecuted scenarios.

## 5. Object Storage Integration

- **Priority:** Future
- **Status:** Planned

The current storage implementation uses a private local filesystem behind the StorageService abstraction.

### Implementation scope

- [ ] Evaluate S3-compatible object storage.
- [ ] Implement an alternative StorageService provider.
- [ ] Configure storage provider selection.
- [ ] Preserve protected file access and tenant isolation.
- [ ] Evaluate object lifecycle management.
- [ ] Add storage provider integration tests.

## 6. Dashboard Backend Integration

- **Priority:** Future
- **Status:** Planned

The Dashboard currently uses temporary mock data and feature-local mock API methods.

### Implementation scope

- [ ] Define Dashboard API requirements.
- [ ] Implement backend aggregation endpoints where required.
- [ ] Integrate Dashboard data retrieval with the backend.
- [ ] Remove temporary Dashboard mock data and API methods.
- [ ] Verify organization-scoped statistics.
- [ ] Add integration tests.

## 7. Exclude Generated Prisma Client from Format Checks

- **Priority:** Low
- **Status:** Planned

The backend `npm run format:check` command uses the Prettier glob `src/**/*.ts`, which also matches generated Prisma Client files under `backend/src/generated/prisma/`.

### Implementation scope

- [ ] Exclude generated Prisma Client files from format checking without modifying generated files, weakening checks for authored source, or changing default AI verification.

## 8. Backend Dependency Security Remediation

- **Priority:** High
- **Status:** Resolved

### Application dependency fixes

- The lockfile resolves `cross-spawn` to `7.1.2` through `argon2 → cross-env` in both images and through `prisma → @prisma/dev → foreground-child` in the migration image. Both parents accept `^7.0.6`. The update clears all three Windows advisories and includes the Windows batch-file regression fix. [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f), [7.1.2 release](https://github.com/moxystudio/node-cross-spawn/releases/tag/v7.1.2)
- The manifest pins `@nestjs/cli` to `12.0.14`. The override scoped to `@nestjs/cli@12.0.14` resolves `minimatch` to `11.0.10` because the CLI pins `11.0.9`, which has a cache-poisoning advisory. Remove the override when upgrading to a compatible CLI release that natively resolves `11.0.10` or a later patched version. [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4), [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75), [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w)
- The override scoped to `@prisma/config@7.10.1` resolves `effect` to `3.22.1` because the published configuration package pins `3.20.0`. Remove the override when upgrading to a compatible stable Prisma 7 release whose configuration package resolves `3.22.1` or a later patched version. After removing either override, verify the installed dependency tree and rerun the affected application and image checks. [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw), [Prisma #31125](https://github.com/prisma/orm/issues/31125)

### Verification

- A clean `npm ci` passed. Full, production, and `--omit=dev --omit=optional` lockfile audits each reported zero vulnerabilities. The rebuilt Linux ARM64 images also reported zero in lockfile audits and in separate npm registry advisory queries using their installed application inventories. The runtime inventory contains 148 distinct package/version pairs and omits Nest CLI, Prisma CLI, TypeScript, and Effect. The migration inventory contains 454 distinct pairs and includes both scoped overrides.
- Backend lint, typecheck, all 76 unit tests, all 48 HTTP integration tests, and the production build passed. Prisma `7.10.1` loaded its configuration, validated the schema, and generated the client.
- Both rebuilt images passed the offline checks as UID 1000, including the native Argon2 `0.45.2` hash and verify round trip, runtime upload-directory writes, and the migration image's Prisma CLI and schema validation. Both existing migrations applied to disposable PostgreSQL and Prisma reported the schema up to date. The isolated Compose smoke passed backend health, frontend login page, registration, login, authenticated document listing, upload, download, deletion, logout, and session revocation.

### Image-level findings and C.7 follow-up

- Both images include npm `11.19.0` with 50 advisories in its bundled dependencies, including two for `minimatch` `10.2.5` and 20 for `tar` `7.5.19`. The runtime starts directly with Node. The migration command uses npm to launch the installed Prisma CLI and does not install packages or extract uploads. Package installation during image builds does use npm's archive tooling. [Minimatch glob advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249), [Minimatch escaping advisory](https://github.com/advisories/GHSA-c859-jr93-m5j4), [Representative tar advisory](https://github.com/advisories/GHSA-ph3c-p786-j4rp)
- Both images have the same 91 Debian binary package versions. Comparing installed source versions with the Debian Bookworm Security Tracker identified 141 open or below-fix CVE/source-package pairs, including 25 with a published fixed version above the installed version. Four of those 25 affect glibc (`2.36-9+deb12u14`, fixed in `2.36-9+deb12u15`). These are version matches. [Debian Security Tracker](https://security-tracker.debian.org/tracker/)

Application dependency remediation remains resolved. The image-level findings below were reviewed during C.7 and remain as residual risks; they do not reopen the application dependency remediation in BACKLOG #8.

### C.7 residual image risks

- C.7 moved the application images to Node.js `24.24.0` and applied available targeted Debian security updates. The backend runtime and migration image inventories then had zero below-fixed-version matches, 130 open and one undetermined Bookworm CVE/source-package matches in the tracker snapshot. Both application dependency inventories had zero npm advisory matches; npm bundled in the image had 28. These are package/version matches, not proof of exploitability.
- On 2026-12-15, the PostgreSQL `17.12` Alpine image contained `krb5-libs` `1.22.3-r0`. Alpine's security database lists seven CVEs fixed in `1.22.4-r0`. The Redis `8.12.2` Alpine image contained BusyBox `1.37.0-r30`; Alpine lists CVE-2026-140044 as fixed in `1.37.0-r31`. The Redis service does not start the BusyBox HTTP daemon involved in that advisory. These are package-version matches, not confirmed exploitability.
- The PostgreSQL and Redis assessments compared installed Alpine packages with Alpine's published security fixes and reviewed upstream release information. They did not provide a complete image vulnerability scan or identify all unfixed issues. Review these findings and refreshed image digests before deployment; image-version changes require approval.
- Image security coverage remains incomplete. The layer inspection checked changed image layers for common key and credential patterns; it skipped binary and large files and does not cover every secret format or build-only layer. Docker Scout could not scan images because it required authentication. Refresh the Debian, Alpine and npm advisory comparisons as their data changes.
- The C.7 full-stack verification used HTTP clients to verify cookies, redirects, BFF forwarding, authorization, document operations, persistence across application-container recreation and host-based development. It did not provide interactive browser E2E coverage. BACKLOG #9 remains open for frontend dependency remediation and final updated frontend image security verification.

## 9. Frontend Dependency Security Remediation

- **Priority:** High
- **Status:** Planned
- **Target:** Before Engineering Foundation Block C is complete

Address the C.3 audit findings in a separate dependency remediation PR. Complete remediation before deploying the frontend to any externally accessible environment.

### C.3 audit findings

The full `npm audit` flagged 19 package entries, including 17 critical and two moderate entries. Several lint packages inherited the severity of the same transitive dependency. The production audit flagged one package, `next` 16.4.0, with ten advisories, including two critical findings. Both audits describe the project dependency tree. The C.3 review also inspected the Linux ARM64 standalone image for traced packages, vendored code, and base-image tooling.

- **Next.js 16.4.0, SVG image optimization RCE.** The standalone image loads `sharp` 0.35.5, which meets the mitigation specified by the advisory. Next.js 16.4.1 provides the framework fix. [GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw)
- **Next.js 16.4.0, typed-array cache RCE.** The application enables Cache Components and has no `use cache` functions, so the required application path was absent during review. Next.js 16.4.1 provides the framework fix. [GHSA-673q-mjm6-r5xr](https://github.com/advisories/GHSA-673q-mjm6-r5xr)
- **Other Next.js advisories.** The image's Server Action manifest contained no actions. The self-hosted BFF reconstructs upstream responses using an allowlist that excludes upstream HTTP framing headers, which reduces exposure to the forwarding advisory. Partial Prefetching is enabled, so the reported shared-shell cache poisoning configuration does not apply. Review all remaining runtime findings as part of the upgrade, including the Image Optimization SVG rejection bypass. [Server Actions DoS advisory](https://github.com/advisories/GHSA-p3m5-59mp-jv5r), [Self-hosted forwarding advisory](https://github.com/advisories/GHSA-pc58-hwjq-p385), [November 2026 Next.js security release](https://nextjs.org/blog/november-2026-security-release)
- **`cross-spawn` 7.0.6 via ESLint.** The audited lint dependency is absent from the standalone application tree. Next.js includes a separate vendored copy pinned upstream to 7.0.3. The critical advisory concerns Windows command execution and does not apply to the Linux image. Aim for 7.1.1 or later in the tooling tree to cover all three Windows findings, and verify the vendored version separately after upgrading Next.js. [Critical GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [High GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [High GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f), [Next.js 16.4.0 source pin](https://github.com/vercel/next.js/blob/v16.4.0/packages/next/package.json)
- **`minimatch` 10.2.6 via the TypeScript ESLint toolchain.** The audited copy is absent from the standalone application tree. npm in the base image contains a separate affected 10.2.5 copy. The frontend starts with `node server.js` and does not invoke npm. Track the lint-tooling and base-image versions separately. [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4)

The local Next.js build exited once with `SecurityFatalError` through its npm-advisory upgrade reminder. Next.js permits a short retry window, which explains why an unchanged retry succeeded with a warning. The installed version remained 16.4.0. The reviewed mitigations describe the current image and application configuration. They do not replace dependency updates.

### Remediation and verification requirements

- [ ] Upgrade Next.js to a supported release that includes at least the 16.4.5 security fixes. Confirm the chosen release against current advisories and verify the resolved `sharp` and vendored dependencies.
- [ ] Update the lint toolchain to resolve the affected `cross-spawn` and `minimatch` dependencies. Review a compatible Node base image update for the affected npm-bundled `minimatch`.
- [ ] Rerun `npm audit` and `npm audit --omit=dev`. Rebuild and inspect the standalone image for the resolved application packages, vendored code, and base-image tooling. Record remaining advisories and whether their affected paths are reachable.
- [ ] Run frontend lint, typecheck, and production build. Rerun the standalone smoke checks with isolated mock backends. Verify non-root startup, public and generated assets, runtime backend URL switching, session forwarding, and the BFF's existing 502 responses. Verify that local development and the standalone preview still work.

## Backlog Maintenance

Backlog items should be reviewed at the end of each development milestone.

Completed items should be marked as resolved, with references to the relevant implementation commits when practical.

New technical debt should be documented when introduced intentionally rather than being left as an undocumented architectural compromise.
