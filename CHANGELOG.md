# Changelog

All notable changes to AI Knowledge Hub will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Frontend and backend are versioned together as a single application.

## [Unreleased]

## [0.5.0] - 2026-12-09

First formal project release, consolidating the functionality implemented during the initial five development milestones.

### Added

#### Frontend

- React and TypeScript application foundation.
- Next.js App Router architecture with Server and Client Components.
- Feature-oriented application structure.
- Dashboard, Documents, Chat, and Settings UI foundations.
- User registration, login, and logout flows.
- Protected application routes and server-side current-user retrieval.
- Document listing, search, filtering, sorting, and pagination.
- Document details view.
- Multipart document upload with client-side validation.
- Protected document download.
- Document deletion with confirmation and pending request state.
- Structured API error handling.

#### Backend

- NestJS REST API with modular architecture.
- PostgreSQL integration through Prisma ORM.
- Multi-file Prisma schema, database migrations, and development seed.
- User, organization, and membership management.
- Argon2id password hashing and verification.
- Redis-backed authentication sessions.
- HttpOnly session cookies.
- Authentication guards and authenticated user context.
- Organization-scoped document CRUD operations.
- Server-derived organization and uploader identifiers.
- Document querying with pagination, filtering, and sorting.
- DTO-based request validation and standardized API errors.
- Storage abstraction and private local file storage.
- Multipart uploads for PDF, DOCX, TXT, and Markdown files up to 20 MiB.
- Basic file content validation.
- Protected streaming file downloads.
- Physical file deletion and compensating cleanup operations.

#### Infrastructure and Testing

- Docker Compose configuration for PostgreSQL and Redis.
- Environment-based application configuration.
- Frontend and backend static analysis.
- Backend unit and HTTP integration tests.
- Local storage operation tests.
- Document lifecycle and tenant isolation test coverage.
- Project roadmap and technical backlog.

### Changed

- Migrated the frontend to the Next.js App Router.
- Replaced temporary document data with backend API integration.
- Migrated browser-based authentication and document requests to explicit same-origin Next.js BFF Route Handlers.
- Replaced metadata-only document creation with multipart file uploads.
- Separated document metadata persistence from physical file storage.
- Introduced shared backend request forwarding and API error handling.

### Fixed

- Organization slug uniqueness during registration.
- Authentication form state and stale server validation errors.
- Redundant current-user requests after authentication.
- Missing document uploader persistence.
- Document list consistency after deletion.

### Security

- Enforced server-side session validation.
- Enforced organization membership checks for document operations.
- Prevented clients from assigning arbitrary document organization and uploader identifiers.
- Restricted physical file access to authenticated and authorized backend operations.
- Introduced server-generated storage keys and storage path validation.

[Unreleased]: https://github.com/alexander-derevyanko/ai-knowledge-hub-next/compare/v0.5.0...HEAD
[0.5.0]: https://github.com/alexander-derevyanko/ai-knowledge-hub-next/releases/tag/v0.5.0
