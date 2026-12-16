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
- The C.7 full-stack verification used HTTP clients to verify cookies, redirects, BFF forwarding, authorization, document operations, persistence across application-container recreation and host-based development. It did not provide interactive browser E2E coverage. Frontend dependency remediation and updated image verification are recorded in BACKLOG #9; remaining pre-deployment security work is tracked in BACKLOG #10.

## 9. Frontend Dependency Security Remediation

- **Priority:** High
- **Status:** Resolved

### Dependency remediation

- Updated `next` and `eslint-config-next` from `16.4.0` to `16.5.2`. The Next.js update addresses the earlier [SVG image optimization RCE](https://github.com/advisories/GHSA-2464-fhr4-w9xw), [typed-array cache RCE](https://github.com/advisories/GHSA-673q-mjm6-r5xr), and subsequent security fixes, including the [December 2026 release](https://www.netlify.com/changelog/2026-12-15-nextjs-security-vulnerabilities/).
- Resolved `cross-spawn` to `7.1.2`, the `typescript-eslint` family to `8.76.0`, its `minimatch` to `11.0.13`, `sharp` to `0.35.6`, and affected `semver` copies to `6.3.2` or `7.8.6`, without overrides. React, React DOM, ESLint, and TypeScript were preserved. Relevant advisories include [cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [minimatch](https://github.com/advisories/GHSA-c859-jr93-m5j4), and [semver](https://github.com/advisories/GHSA-rfgr-cjwv-66j6).
- On 2026-12-16, full, production, and production-without-optional lockfile audits each reported zero vulnerabilities. A separate registry advisory query for the installed Linux ARM64 standalone application inventory also returned no matches. These results exclude vendored and native code and npm bundled with Node.
- The frontend Dockerfile upgrades Debian `login` and `passwd` to `1:4.13.1+dfsg1-0+deb12u1`, fixing [CVE-2026-150246](https://security-tracker.debian.org/tracker/CVE-2026-150246). The final image uses Node `24.24.0`; its ARM64 sharp `0.35.6` native module loaded with libvips `8.18.8`. Compared with the preceding frontend image, installed application versions, sharp native-version output, and hashes of the three prioritized vendored modules were unchanged; only `login` and `passwd` package versions changed.

### Verification and remaining risks

- Clean `npm ci --include=optional`, frontend lint, typecheck, and production build passed with CI Node `24.21.0`. Scoped formatting and diff checks passed. The frontend has no automated test suite.
- The final frontend runtime image built and ran as UID 1000 with a writable cache, dropped capabilities, and `no-new-privileges`. An isolated Compose stack verified migration completion and startup gating, all four service health checks, public and generated assets, registration, login, authenticated navigation and document listing, upload, download, deletion, and upload persistence after backend recreation. Logout revoked the original session cookie. HTTP-client checks verified BFF cookie and allowed-header forwarding, status, runtime backend URL switching, and the existing 502 response. Sidebar icon values were empty in the baseline; no icon rendering regression was established. These checks were not interactive browser E2E tests.
- Host development and the existing standalone production preview started on isolated loopback ports and returned HTTP 200. Both used an intentionally unavailable backend and logged connection errors; this establishes startup and HTTP availability, not successful host-to-backend integration.
- Next.js ships vendored compression, image-size, and cross-spawn code. Its router includes a downstream compression disconnect cleanup, but equivalence to the upstream fix across all cases is unverified. The ICNS parser contains a zero-progress loop; the inspected image optimizer call is guarded by development mode. The cited cross-spawn Windows condition does not apply to the Linux runtime. These findings remain risks, not resolved vulnerabilities. [Compression advisory](https://github.com/advisories/GHSA-vc2v-76pw-4v95), [image-size advisory](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr), [cross-spawn advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m).
- npm `11.21.3` bundled in the frontend image had 28 registry advisory matches across `glob`, `minimatch`, and `tar`; the runtime starts directly with Node, while npm is used during builds. The Debian tracker comparison identified open and undetermined source-package findings, including unfixed [CVE-2024-56433](https://security-tracker.debian.org/tracker/CVE-2024-56433). ESLint `9.39.5` is unsupported; the `unrs-resolver` install-script warning did not prevent the tested install, lint, or build.
- The security review did not exhaustively assess other vendored packages or native codecs, and did not provide a complete authenticated image scan. Prior C.7 scanner and database-image limitations remain documented under BACKLOG #8. Resolving this item does not establish external deployment readiness; see BACKLOG #10.

## 10. Pre-deployment Security Hardening & Vulnerability Scanning

- **Priority:** High
- **Status:** Planned

External deployment is conditional on resolving or explicitly accepting the remaining material security risks.

- [ ] Establish authenticated, reproducible image scanning and document scanner coverage and limitations for application, build, PostgreSQL, and Redis images. Refresh image digests and review the C.7 residual findings under BACKLOG #8.
- [ ] Complete reachable vendored-code and native-codec advisory assessment, including compression cleanup equivalence and image-size development/build exposure; assess supported mitigations or upstream fixes without treating version matches alone as confirmed exploits.
- [ ] Reassess Debian, Alpine, and Node/npm-bundled findings, available fixes, and build-time exposure; record dispositions and any explicit risk acceptance.
- [ ] Plan maintenance of unsupported ESLint and review npm install-script policy and reproducibility across supported platforms.
- [ ] Repeat dependency, native, OS, and image advisory reviews periodically and before external deployment; document ownership and acceptance of residual risks.

## Backlog Maintenance

Backlog items should be reviewed at the end of each development milestone.

Completed items should be marked as resolved, with references to the relevant implementation commits when practical.

New technical debt should be documented when introduced intentionally rather than being left as an undocumented architectural compromise.
