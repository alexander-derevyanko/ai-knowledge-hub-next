# AI Knowledge Hub — Backend

The backend is an independent REST API application for AI Knowledge Hub, built with NestJS, TypeScript, Prisma ORM, PostgreSQL, and Redis.

It provides authentication, authorization, domain operations, persistent data management, and private document storage.

The backend follows modular architecture and remains the source of truth for business logic, validation, security, and tenant isolation.

**Status:** Active development.

## Technology Stack

### Runtime and Framework

| Technology              | Version |
| ----------------------- | ------- |
| Node.js                 | 24.x    |
| NestJS Core             | ^12.0.1 |
| NestJS Platform Express | ^12.0.1 |
| NestJS Config           | ^12.1.1 |
| TypeScript              | ^6.0.2  |
| RxJS                    | ^7.8.1  |

The application uses ECMAScript modules (ESM) and TypeScript `NodeNext` module resolution.

### Database and Infrastructure

| Technology                | Version   |
| ------------------------- | --------- |
| PostgreSQL                | 17-alpine |
| Prisma ORM                | ^7.10.1   |
| Prisma Client             | ^7.10.1   |
| Prisma PostgreSQL Adapter | ^7.10.1   |
| PostgreSQL Driver (`pg`)  | ^8.23.1   |
| Redis Server              | 8-alpine  |
| Redis Client              | ^6.3.1    |

### Security and Validation

| Technology        | Version |
| ----------------- | ------- |
| Argon2            | ^0.45.2 |
| class-validator   | ^0.15.1 |
| class-transformer | ^0.5.1  |
| cookie-parser     | ^1.4.7  |

Multipart uploads use Multer through NestJS Platform Express. Physical file operations use the Node.js File System API and Streams.

### Testing and Code Quality

| Technology      | Version   |
| --------------- | --------- |
| Vitest          | ^4.1.2    |
| Supertest       | ^7.0.0    |
| Oxlint          | ^1.58.0   |
| oxlint-tsgolint | ^7.0.2001 |
| Prettier        | ^3.4.2    |

Package versions reflect dependency declarations in `package.json`. Exact resolved dependency versions are maintained in `package-lock.json`.

## Architecture

The backend follows NestJS modular architecture.

```text
                    Next.js Application
                            |
                     NestJS REST API
                            |
                  Controllers and Guards
                            |
                     Domain Services
                            |
          +-----------------+-----------------+
          |                 |                 |
     PrismaService      RedisService     StorageService
          |                 |                 |
     PostgreSQL           Redis        LocalStorageService
                                              |
                                       Private Filesystem
```

Controllers handle HTTP concerns, DTOs validate incoming requests, services implement application logic, and infrastructure providers encapsulate external dependencies.

### Project Structure

```text
backend/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   ├── enums.prisma
│   ├── user.prisma
│   ├── organization.prisma
│   ├── document.prisma
│   └── seed.ts
├── src/
│   ├── auth/
│   ├── common/
│   ├── database/
│   ├── documents/
│   ├── health/
│   ├── organizations/
│   ├── redis/
│   ├── security/
│   ├── storage/
│   ├── users/
│   ├── generated/
│   │   └── prisma/
│   ├── app.module.ts
│   ├── configure-app.ts
│   └── main.ts
├── test/
├── prisma7.config.ts
├── package.json
└── README.md
```

### Module Responsibilities

| Module                | Responsibility                                       |
| --------------------- | ---------------------------------------------------- |
| `AuthModule`          | Authentication and session lifecycle                 |
| `SecurityModule`      | Password hashing and verification                    |
| `UsersModule`         | User data operations                                 |
| `OrganizationsModule` | Organizations, memberships, and organization context |
| `DocumentsModule`     | Document management and file lifecycle coordination  |
| `StorageModule`       | Storage abstraction and physical file operations     |
| `PrismaModule`        | Database connection and Prisma integration           |
| `RedisModule`         | Redis connection and session storage                 |
| `HealthModule`        | Application health checks                            |
| `common/`             | Shared application infrastructure                    |

### Frontend Integration

Browser-based authentication and document requests go through explicit Next.js BFF Route Handlers.

Next.js Server Components communicate directly with NestJS through a server-only HTTP client.

Both communication patterns forward the session cookie when required. The BFF also forwards relevant response headers, including `Set-Cookie`.

The frontend uses the following server-only environment variable:

```env
BACKEND_API_URL=http://localhost:3001/api
```

The backend retains credentialed CORS configuration for the configured frontend origin.

The Next.js BFF does not replace backend authentication, authorization, validation, or domain logic.

## Getting Started

### Prerequisites

- Node.js 24.x.
- npm.
- Docker with Docker Compose.

### 1. Install Dependencies

From the repository root:

```bash
cd backend
npm ci
```

### 2. Configure Environment

From the repository root:

```bash
cp .env.docker.example .env.docker
```

Example configuration:

```env
POSTGRES_USER=akh_user
POSTGRES_PASSWORD=replace_with_a_local_password
POSTGRES_DB=ai_knowledge_hub
POSTGRES_PORT=5432
REDIS_PORT=6379

DATABASE_URL=postgresql://akh_user:replace_with_a_local_password@localhost:5432/ai_knowledge_hub?schema=public

REDIS_URL=redis://localhost:6379

UPLOADS_DIR=./storage/uploads
```

Use your own local credentials. Percent-encode the username and password when placing them in `DATABASE_URL`. Use a URL-safe database name such as `ai_knowledge_hub` for compatibility with the PostgreSQL driver and Prisma CLI. If you change an infrastructure host port, update its URL as well.

Run the host backend and Prisma commands from `backend/`. NestJS `ConfigModule` and Prisma CLI's dotenv configuration each load `../.env.docker` relative to the process working directory. Existing process environment variables take precedence over values from that file. The Compose backend and migration service construct their internal database URL at runtime. Host commands continue to use the host URL.

The `.env.docker` file must not be committed.

### 3. Start Infrastructure

From the repository root:

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.dev.yml up -d postgres redis
```

Check service status:

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.dev.yml ps postgres redis
```

Default local service addresses:

| Service    | Address          |
| ---------- | ---------------- |
| PostgreSQL | `127.0.0.1:5432` |
| Redis      | `127.0.0.1:6379` |

Both services use named Docker volumes.

Stop the infrastructure:

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.dev.yml down
```

**Warning:** Using `docker compose down -v` removes named volumes and deletes their stored data.

Local uploaded files are stored independently of these Docker volumes.

### 4. Initialize the Database

From `backend/`:

```bash
npm run prisma:migrate:dev
npm run prisma:generate
npm run prisma:seed
```

Prisma Client is generated under:

```text
src/generated/prisma/
```

Generated files must not be edited manually.

### 5. Start the Backend

From `backend/`:

```bash
npm run start:dev
```

Backend URL: http://localhost:3001

All REST API endpoints use the global `/api` prefix.

## Docker Images

Build both images from the repository root using `backend/` as the build context. The final stage is the default application image.

```bash
docker build -t akh-backend:runtime backend
docker build --target migration -t akh-backend:migration backend
```

The runtime image uses Node.js 24.24.0 and applies the available targeted Debian security updates during the build. It runs `node dist/main.js` as the `node` user. Supply `DATABASE_URL` and `REDIS_URL` at runtime. Compose drops all Linux capabilities and prevents privilege escalation for the frontend, backend, and migration services. Compose mounts the project-scoped `uploads_data` volume at `/app/storage/uploads`. The image creates that directory with `node:node` ownership for Docker's default initialization of an empty volume. Existing populated volumes retain their permissions. When restoring data or using a custom mount, ensure the runtime `node` user can traverse the directories, read uploaded files, and write to the storage tree.

Previous isolated full-stack verification used HTTP clients for authentication, BFF requests, document operations, persistence across application-container recreation, and host-based development. Interactive browser E2E coverage remains outstanding.

The migration image contains the Prisma CLI and migrations and uses `npm run prisma:migrate:deploy` as its default command. When starting the migration container, explicitly supply `DATABASE_URL` pointing to the target database.

### Initialize a Compose Database

Before external deployment, resolve the remaining material security risks in [Issue #23](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/issues/23) or obtain explicit repository owner acceptance. For an existing stack, reuse the Compose project name that owns its volumes. If you followed the previous backend README, use `-p akh-local` in every Compose command, including status and shutdown. Follow the [full-stack startup and deployment sequence](../README.md#run-the-full-stack-in-docker-compose) from the repository root, using the same project name throughout and for subsequent restarts.

The one-off migration container runs `prisma migrate deploy` every time, independently of any previously completed migration container. It applies pending migrations and succeeds when there are none. The backend starts only after migration succeeds and both data services are healthy; the frontend starts after backend readiness succeeds. Migrations do not seed data. Back up persistent data before deployments. Running `up` directly does not stop already-running applications before migration.

If migration fails, its output appears in the terminal and both applications remain stopped. Correct the cause and rerun the entire sequence. A failed migration may need Prisma's migration recovery procedure before it can be retried. Do not reset the database or remove volumes to bypass a failure.

`GET /api/health` is the existing liveness endpoint. `GET /api/health/ready` returns 200 when PostgreSQL and Redis respond and 503 otherwise. Readiness requests time out after two seconds and share outstanding dependency checks; if an underlying operation never settles, readiness remains unavailable until that operation settles or the backend is restarted. Container health checks use these HTTP endpoints; an unhealthy status does not itself restart a container. Once a dependency recovers, readiness can recover without restarting the frontend.

For host-based development, start PostgreSQL and Redis using the development override and continue to run Prisma and the backend on the host as described above. The host URLs and migration commands are unchanged. The [full-stack instructions](../README.md#run-the-full-stack-in-docker-compose) cover shutdown and persistent volumes.

### Verify the Images

Verify both images with networking disabled and override their startup commands for these checks.

```bash
docker run --rm --network none akh-backend:runtime sh -ec '
  test "$(node --version)" = v24.24.0
  test "$(id -u)" -ne 0
  test "$NODE_ENV" = production
  test -f dist/main.js
  test ! -e node_modules/.bin/prisma
  test ! -e node_modules/typescript
  npm ls --omit=dev --depth=0
  touch "$UPLOADS_DIR/.write-check"
  node --input-type=module <<"JS"
import assert from "node:assert/strict";
import argon2 from "argon2";
import { PrismaClient } from "./dist/generated/prisma/client.js";

assert.equal(typeof PrismaClient, "function");
const hash = await argon2.hash("smoke-test");
assert(await argon2.verify(hash, "smoke-test"));
JS
'
docker run --rm --network none akh-backend:migration sh -ec '
  test "$(id -u)" -ne 0
  npm exec --offline -- prisma --version
'
```

## Authentication and Authorization

The backend uses server-side session-based authentication.

Passwords are hashed and verified using Argon2id. Registration creates a user, organization, and OWNER membership, followed by an authenticated session.

The browser receives an opaque session identifier through the `session_id` cookie. Session data is stored in Redis.

### Session Configuration

| Property    | Value                 |
| ----------- | --------------------- |
| Cookie name | `session_id`          |
| HttpOnly    | Enabled               |
| SameSite    | Lax                   |
| Path        | `/`                   |
| Session TTL | 7 days                |
| Secure      | Enabled in production |

`AuthGuard` validates the session and loads the authenticated user context. The `CurrentUser` decorator provides this context to controllers.

Logout invalidates the Redis session and clears the session cookie.

### Organization Context

Organization-owned operations are scoped by authenticated user memberships.

- Users belonging to one organization receive that organization context automatically.
- Users belonging to multiple organizations must select an organization through the `x-organization-id` header.
- Organization membership is validated by the backend.
- Organization and uploader identifiers are derived from the authenticated user context rather than trusted client-provided values.

Document listing, retrieval, updates, downloads, and deletion are scoped by the resolved organization.

## Database

PostgreSQL is the primary persistent data store. Prisma provides database access, schema management, migrations, and client generation.

### Prisma Schema Organization

The Prisma schema uses a multi-file structure:

```text
prisma/
├── schema.prisma
├── enums.prisma
├── user.prisma
├── organization.prisma
├── document.prisma
├── seed.ts
└── migrations/
```

- `schema.prisma` contains generator and datasource configuration.
- `enums.prisma` contains shared database enums.
- Domain-specific schema files contain their respective models.
- `seed.ts` provides initial development data.
- `migrations/` contains versioned database migrations.

Prisma configuration is maintained in `prisma7.config.ts`.

### Database Naming Conventions

| Concept          | Prisma              | PostgreSQL                    |
| ---------------- | ------------------- | ----------------------------- |
| Models / tables  | PascalCase singular | lowercase plural `snake_case` |
| Fields / columns | `camelCase`         | `snake_case`                  |
| Enum types       | PascalCase          | lowercase `snake_case`        |
| Enum values      | UPPERCASE           | UPPERCASE                     |

Examples:

| Prisma               | PostgreSQL             |
| -------------------- | ---------------------- |
| `User`               | `users`                |
| `OrganizationMember` | `organization_members` |
| `passwordHash`       | `password_hash`        |
| `storageKey`         | `storage_key`          |
| `uploadedById`       | `uploaded_by_id`       |
| `OrganizationRole`   | `organization_role`    |

Prisma `@map` and `@@map` attributes connect application-level names to physical database objects.

### Creating Migrations

Create and apply a development migration:

```bash
npm run prisma:migrate:dev -- --name add_new_feature
```

Create a migration without applying it:

```bash
npm run prisma:migrate:dev:create -- --name add_new_feature
```

Review the generated SQL under `prisma/migrations/` before applying it:

```bash
npm run prisma:migrate:dev
```

Apply existing migrations in deployment environments:

Before external deployment, resolve the remaining material security risks in [Issue #23](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/issues/23) or obtain explicit repository owner acceptance. For full-stack Compose deployments, follow the [full-stack sequence](../README.md#run-the-full-stack-in-docker-compose), including stopping both applications first.

```bash
npm run prisma:migrate:deploy
```

Do not use `migrate dev` as a production deployment command.

### Development Seed

The development seed creates initial users, organizations, memberships, and document metadata.

It is designed to be idempotent.

The seeded placeholder password hash is not a valid authentication credential. Register a development account to test authentication.

Seeded document records may not reference physical files. Upload actual documents to test file operations.

**Warning:** Database resets remove development records but do not automatically remove uploaded files from local storage.

## File Storage

Document metadata and storage references are persisted in PostgreSQL. Physical file contents are managed separately through `StorageService`.

The current implementation uses `LocalStorageService`, provided through NestJS dependency injection.

### Configuration

The storage root is configured through:

```env
UPLOADS_DIR=./storage/uploads
```

Relative paths are resolved against the backend process working directory.

When started from `backend/`, the default directory is:

```text
backend/storage/uploads/
```

The directory is created when required and excluded from version control.

The backend process must have appropriate read and write permissions. Uploaded files must not be exposed through public static file serving.

### Storage Contract

```ts
import type { Readable } from 'node:stream';

export abstract class StorageService {
  abstract save(content: Buffer): Promise<string>;
  abstract read(storageKey: string): Promise<Readable>;
  abstract delete(storageKey: string): Promise<void>;
}
```

Storage keys are generated by the backend using UUID-based identifiers and directory sharding.

Original filenames are stored as document metadata rather than used as physical storage paths.

The current implementation supports buffered uploads, streaming downloads, and idempotent physical file deletion.

### Data Consistency

PostgreSQL and file storage do not share an atomic transaction.

The backend uses compensating cleanup during document creation and a database-first strategy during deletion.

Failed physical cleanup is logged. Automatic retries and orphaned file reconciliation are not implemented yet.

Pause document writes when taking a coordinated PostgreSQL backup and upload tree backup. Restore the matching database and file backups together, preserving the relative storage keys, then verify that authenticated downloads succeed.

Planned storage improvements include [streaming uploads](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/issues/16), [reliable cleanup](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/issues/18), and [object storage integration](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/issues/20).

## API Overview

The backend exposes a REST API under the `/api` prefix.

### Authentication

| Method | Endpoint             | Description                                  |
| ------ | -------------------- | -------------------------------------------- |
| POST   | `/api/auth/register` | Register and create an authenticated session |
| POST   | `/api/auth/login`    | Authenticate and create a session            |
| GET    | `/api/auth/me`       | Retrieve the authenticated user              |
| POST   | `/api/auth/logout`   | Invalidate the current session               |

### Documents

| Method | Endpoint                  | Description                                                |
| ------ | ------------------------- | ---------------------------------------------------------- |
| GET    | `/api/documents/info`     | Retrieve protected module information                      |
| GET    | `/api/documents`          | List and query documents                                   |
| POST   | `/api/documents`          | Upload a document                                          |
| GET    | `/api/documents/:id`      | Retrieve document metadata                                 |
| GET    | `/api/documents/:id/file` | Download a stored file                                     |
| PATCH  | `/api/documents/:id`      | Update document metadata                                   |
| DELETE | `/api/documents/:id`      | Delete document metadata and attempt physical file cleanup |

Document endpoints require authentication and organization-scoped authorization.

Document creation accepts `multipart/form-data` containing `file`, `title`, and `category`.

Supported formats are PDF, DOCX, TXT, and Markdown. The maximum file size is 20 MiB.

Document listing supports pagination, search, category and status filtering, and sorting.

Successful document deletion returns `204 No Content`.

### Validation and Error Handling

Incoming requests are validated through DTOs and the global NestJS `ValidationPipe`.

Unknown request properties are rejected.

File uploads additionally enforce size limits, supported extensions, and basic content validation.

A global HTTP exception filter provides a consistent error response structure:

```json
{
  "statusCode": 404,
  "code": "DOCUMENT_NOT_FOUND",
  "message": "Document not found"
}
```

Validation errors include a `VALIDATION_ERROR` code and field-level details.

Unexpected internal errors are returned without exposing implementation details.

## Testing

The backend uses Vitest and Supertest.

### Unit Tests

Unit tests verify individual services, guards, controllers, and storage operations in isolation.

```bash
npm run test
```

### HTTP Integration Tests

HTTP integration tests run the NestJS application and exercise actual HTTP endpoints.

External dependencies such as Prisma, Redis, and document storage are replaced with test doubles where appropriate.

```bash
npm run test:e2e
```

Although these tests use the `*.e2e-spec.ts` naming convention, they are currently HTTP integration tests rather than full end-to-end tests against real infrastructure.

### Full Verification

Run from `backend/`:

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

## Development Commands

Run commands from `backend/`.

### Application

| Command               | Purpose                                          |
| --------------------- | ------------------------------------------------ |
| `npm run start`       | Start the application                            |
| `npm run start:dev`   | Start in watch mode                              |
| `npm run start:debug` | Start in debug mode                              |
| `npm run start:prod`  | Start the production build                       |
| `npm run build`       | Generate Prisma Client and build the application |
| `npm run deploy`      | Run the NestJS deployment command                |

### Code Quality

| Command                | Purpose                      |
| ---------------------- | ---------------------------- |
| `npm run lint`         | Run type-aware Oxlint        |
| `npm run typecheck`    | Run TypeScript type checking |
| `npm run format`       | Format source and test files |
| `npm run format:check` | Check formatting             |

### Testing

| Command              | Purpose                     |
| -------------------- | --------------------------- |
| `npm run test`       | Run unit tests              |
| `npm run test:watch` | Run tests in watch mode     |
| `npm run test:cov`   | Run tests with coverage     |
| `npm run test:debug` | Run tests with the debugger |
| `npm run test:e2e`   | Run HTTP integration tests  |

### Prisma

| Command                             | Purpose                                 |
| ----------------------------------- | --------------------------------------- |
| `npm run prisma:generate`           | Generate Prisma Client                  |
| `npm run prisma:format`             | Format Prisma schema files              |
| `npm run prisma:validate`           | Validate the Prisma schema              |
| `npm run prisma:migrate:dev`        | Create and apply development migrations |
| `npm run prisma:migrate:dev:create` | Create a migration without applying it  |
| `npm run prisma:migrate:deploy`     | Apply pending migrations                |
| `npm run prisma:migrate:status`     | Check migration status                  |
| `npm run prisma:migrate:reset`      | Reset the development database          |
| `npm run prisma:seed`               | Execute the development seed            |
| `npm run prisma:studio`             | Open Prisma Studio                      |

**Warning:** `prisma:migrate:reset` is destructive. It removes existing development data and does not automatically remove physical document files.

## Documentation

- [Project README](../README.md) — application overview and full-stack setup.
- [Changelog](../CHANGELOG.md) — project release history.
- [Roadmap](../docs/ROADMAP.md) — development milestones.
- [GitHub Issues](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/issues) — active tasks, priorities, and status.

Backend releases are versioned together with the frontend as part of the AI Knowledge Hub application.
