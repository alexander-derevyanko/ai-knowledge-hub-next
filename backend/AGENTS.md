# Backend Agent Instructions

## NestJS and TypeScript

- Use `nestjs-engineering` for NestJS implementation, debugging, review, and backend test design, implementation, or review. Use `project-verification` for application checks; command-only verification does not require the NestJS engineering skill.

This application may use a newer NestJS version than the agent's training data.

Consult the installed package versions and relevant official documentation when changing framework-specific behavior:

https://docs.nestjs.com/llms.txt

- Follow the existing NestJS modular architecture and dependency injection patterns.
- Keep controllers focused on HTTP concerns, services on application logic, and infrastructure providers on external dependencies.
- Prefer existing NestJS capabilities and project dependencies before introducing new libraries.
- Preserve the current Express-based HTTP platform.
- This project uses ESM and TypeScript NodeNext module resolution.
- Use `.js` extensions for relative imports.
- Use `import.meta.dirname` instead of `__dirname` when needed.
- Use type-only imports where appropriate.

## API and Validation

- Follow existing DTO and request validation conventions using `class-validator` and `class-transformer`.
- Preserve the global `ValidationPipe` configuration.
- Reuse existing exception handling and error response conventions.
- Do not expose internal implementation details through API errors.
- Keep API contracts consistent with the frontend integration.

## Authentication and Authorization

- Preserve Redis-backed server-side sessions and existing cookie security settings.
- Use existing authentication guards and authenticated user context.
- Resolve and validate organization context through the existing membership-based mechanisms.
- Scope organization-owned data operations to the authorized organization.
- Do not trust client-provided ownership identifiers.
- Preserve authorization checks for document metadata and physical file access.

## Database

- Use Prisma and existing database providers for persistent data access.
- Follow the multi-file Prisma schema organization.
- Follow database naming conventions documented in `backend/README.md`.
- Never manually edit generated Prisma Client files in `src/generated/prisma/`.
- Do not modify schemas, create or apply migrations, reset databases, or run seed operations without explicit approval.

## File Storage

- Access physical document files through the existing storage abstraction.
- Preserve private storage and authenticated file access.
- Do not use original filenames as physical storage paths.
- Preserve upload validation and storage lifecycle guarantees.
- Account for database and file storage consistency when changing document operations.

## Testing

- Use Vitest and Supertest following existing test conventions.
- Use `vi.fn()` and other Vitest APIs instead of Jest APIs.
- Keep unit tests isolated from external infrastructure.
- Follow existing HTTP integration test patterns and infrastructure test doubles.
- Do not treat the current HTTP integration suite as full end-to-end coverage against real infrastructure.
- Define static test fixtures and constants outside `describe` blocks when they do not require per-test initialization.
- Add or update tests for changed behavior, including relevant failure and authorization scenarios.
- Do not weaken existing assertions to make tests pass.

## Verification

Run backend verification commands from `backend/`.

Use the available scripts in `backend/package.json`. Preserve type-aware linting and the distinction between unit tests and HTTP integration tests.

Use the existing Prisma generation workflow when generated client files are required.
