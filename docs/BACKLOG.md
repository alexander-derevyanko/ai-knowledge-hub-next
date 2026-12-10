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

## Backlog Maintenance

Backlog items should be reviewed at the end of each development milestone.

Completed items should be marked as resolved, with references to the relevant implementation commits when practical.

New technical debt should be documented when introduced intentionally rather than being left as an undocumented architectural compromise.
