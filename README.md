# AI Knowledge Hub

AI Knowledge Hub is a full-stack application designed to help users organize, manage, and interact with their knowledge.

The project aims to evolve into an AI-powered knowledge workspace combining document management, semantic search, and context-aware AI assistance.

It is developed as a long-term portfolio project with a focus on maintainable architecture, type safety, security, and production-oriented engineering practices.

**Status:** Active development.

## Key Features

- User registration, login, and session-based authentication.
- Organization-based workspaces and tenant isolation.
- Document management with search, filtering, sorting, and pagination.
- Document upload, protected download, and deletion.
- Support for PDF, DOCX, TXT, and Markdown files up to 20 MiB.
- Private file storage and persistent document metadata.
- Server-side rendering and same-origin API integration.

Document processing, semantic search, and AI-powered capabilities are under planned development.

See the [Roadmap](docs/ROADMAP.md) for upcoming capabilities.

## Technology Stack

### Frontend

| Technology        | Version |
| ----------------- | ------- |
| Next.js           | 16.5.2  |
| React / React DOM | 19.3.0  |
| TypeScript        | ^5      |
| React Hook Form   | ^7.90.0 |
| Sonner            | ^2.0.8  |
| ESLint            | ^9      |
| Prettier          | ^3.9.10 |

The frontend uses the Next.js App Router, React Server Components, Client Components, and CSS.

### Backend

| Technology        | Version   |
| ----------------- | --------- |
| Node.js           | 24.x      |
| NestJS            | ^12.0.1   |
| TypeScript        | ^6.0.2    |
| Prisma ORM        | ^7.10.1   |
| PostgreSQL        | 17-alpine |
| Redis Server      | 8-alpine  |
| Redis Client      | ^6.3.1    |
| Argon2            | ^0.45.2   |
| class-validator   | ^0.15.1   |
| class-transformer | ^0.5.1    |
| Vitest            | ^4.1.2    |
| Oxlint            | ^1.58.0   |

See the [Backend README](backend/README.md) for additional backend dependencies and implementation details.

### Infrastructure and Development Tools

- Docker and Docker Compose.
- Node.js 24.21.0 and npm 11.19.0 for host-based development and CI.
- Container images use Node.js 24.24.0 and bundled npm 11.21.3.
- Git.
- Husky ^9.1.7.
- lint-staged ^17.6.0.

Package versions reflect the dependency declarations in the corresponding `package.json` files. Exact resolved dependency versions are maintained in `package-lock.json`.

## Architecture

AI Knowledge Hub consists of two independently runnable applications:

- **Frontend:** Next.js application responsible for the user interface, routing, server-side rendering, and Backend-for-Frontend (BFF) integration.
- **Backend:** NestJS REST API responsible for authentication, authorization, domain logic, persistent data, and document storage.

### High-Level Architecture

```text
                         Browser
                            |
                    Next.js Application
                            |
               +------------+------------+
               |                         |
         BFF Route Handlers       Server Components
               |                         |
               +------------+------------+
                            |
                  Server-only HTTP Client
                            |
                     NestJS REST API
                            |
          +-----------------+-----------------+
          |                 |                 |
     PostgreSQL           Redis         StorageService
          |                 |                 |
   Persistent Data       Sessions      Local File Storage
```

### Frontend and Backend Communication

The application uses two communication patterns:

- **Browser-to-backend through BFF:** Browser requests go through explicit same-origin Next.js Route Handlers, which forward requests and relevant response headers to and from NestJS.
- **Server-to-backend:** Next.js Server Components and server-side application logic communicate directly with NestJS through a server-only HTTP client.

The current session cookie is forwarded when authentication is required.

Server Components do not call the application's own BFF Route Handlers.

NestJS remains responsible for session validation, authorization, request validation, business logic, and tenant isolation.

### Data and Infrastructure

- **PostgreSQL:** Persistent application data, including users, organizations, memberships, and document metadata.
- **Redis:** Server-side authentication sessions with a configured TTL.
- **Local File Storage:** Private storage for uploaded document contents, accessed through a backend storage abstraction.
- **Docker Compose:** Full-stack runtime and PostgreSQL and Redis for host-based development.

Document contents are stored separately from PostgreSQL. File access is controlled through authenticated and organization-scoped backend endpoints.

### Repository Structure

```text
ai-knowledge-hub-next/
├── backend/
│   ├── prisma/
│   ├── src/
│   ├── test/
│   ├── package.json
│   └── README.md
├── src/
│   ├── app/
│   ├── features/
│   └── shared/
├── docs/
│   └── ROADMAP.md
├── public/
├── docker-compose.yml
├── docker-compose.dev.yml
├── .env.docker.example
├── next.config.ts
├── package.json
├── CHANGELOG.md
└── README.md
```

The frontend follows feature-oriented organization, while the backend follows NestJS modular architecture.

## Host-Based Development

### Prerequisites

- Node.js 24.x.
- npm.
- Docker with Docker Compose.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/alexander-derevyanko/ai-knowledge-hub-next
cd ai-knowledge-hub-next
```

### 2. Install Dependencies

Install frontend dependencies:

```bash
npm ci
```

Install backend dependencies:

```bash
cd backend
npm ci
cd ..
```

### 3. Configure Infrastructure Environment

From the repository root:

```bash
cp .env.docker.example .env.docker
```

Configure the local environment using the provided example.

| Variable            | Purpose                          |
| ------------------- | -------------------------------- |
| `POSTGRES_USER`     | PostgreSQL username              |
| `POSTGRES_PASSWORD` | PostgreSQL password              |
| `POSTGRES_DB`       | PostgreSQL database name         |
| `POSTGRES_PORT`     | PostgreSQL host port             |
| `REDIS_PORT`        | Redis host port                  |
| `DATABASE_URL`      | Backend database connection      |
| `REDIS_URL`         | Backend Redis connection         |
| `UPLOADS_DIR`       | Local document storage directory |

Keep the host-based `DATABASE_URL` and `REDIS_URL` in sync with the published ports. Percent-encode the database username and password in `DATABASE_URL` when they contain URL-special characters. Use a URL-safe database name such as `ai_knowledge_hub` for compatibility with the PostgreSQL driver and Prisma CLI. The default upload directory is `./storage/uploads`, resolved relative to the backend process working directory.

Environment files containing local credentials must not be committed.

### 4. Configure Frontend Environment

Create `.env.local` in the repository root:

```bash
touch .env.local
```

Add the backend API URL:

```env
BACKEND_API_URL=http://localhost:3001/api
```

This server-only variable is used by the Next.js backend client.

Browser requests use same-origin BFF endpoints and do not require a public backend API URL.

### 5. Start Infrastructure

From the repository root:

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.dev.yml up -d postgres redis
```

Check service status:

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.dev.yml ps postgres redis
```

### 6. Initialize the Database

From the backend directory:

```bash
cd backend
npm run prisma:migrate:dev
npm run prisma:generate
npm run prisma:seed
```

This applies development migrations, generates Prisma Client, and populates initial development data.

Seeded document records may not have corresponding physical files. Upload new documents to verify the complete file lifecycle.

### 7. Start the Backend

From `backend/`, in a separate terminal:

```bash
npm run start:dev
```

Backend URL: http://localhost:3001

The REST API is available under the `/api` prefix.

### 8. Start the Frontend

From the repository root, in another terminal:

```bash
npm run dev
```

Frontend URL: http://localhost:3000

Register a development account to access protected application features.

For additional configuration and database management instructions, see the [Backend README](backend/README.md).

## Run the Full Stack in Docker Compose

External deployment is conditional on resolving or explicitly accepting the remaining material security risks. Explicit acceptance of residual material risks requires repository owner approval. See [Issue #23](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/issues/23).

Copy `.env.docker.example` to `.env.docker` if needed and configure the PostgreSQL credentials. If you switch from host-based infrastructure to full-stack mode, bring down the development services with the same project name before starting the base configuration. Compose reuses that project's PostgreSQL and Redis volumes.

For an existing stack, reuse the Compose project name that owns its volumes. If you followed the previous backend README, add `-p akh-local` after `docker compose` in every command below, including status and shutdown. If you used a different project name, use that name throughout.

For initial startup and every subsequent deployment, run this sequence from the repository root. It stops both applications before migration, keeps the data services and volumes, and stops on the first failure:

```bash
docker compose --env-file .env.docker -f docker-compose.yml stop frontend backend && \
docker compose --env-file .env.docker -f docker-compose.yml build migrate backend frontend && \
docker compose --env-file .env.docker -f docker-compose.yml up -d --wait postgres redis && \
docker compose --env-file .env.docker -f docker-compose.yml run --rm --no-deps migrate && \
docker compose --env-file .env.docker -f docker-compose.yml up -d --no-deps --wait backend && \
docker compose --env-file .env.docker -f docker-compose.yml up -d --no-deps --wait frontend
```

Check service status with:

```bash
docker compose --env-file .env.docker -f docker-compose.yml ps -a
```

| Service    | Address from the Compose network | Published address           |
| ---------- | -------------------------------- | --------------------------- |
| Frontend   | `http://frontend:3000`           | `127.0.0.1:3000` by default |
| Backend    | `http://backend:3001/api`        | Internal only               |
| PostgreSQL | `postgres:5432`                  | Internal only               |
| Redis      | `redis://redis:6379`             | Internal only               |

Open http://localhost:3000 or set `FRONTEND_PORT` to use a different loopback port. Exported shell variables take precedence over values in `--env-file` for Compose interpolation. Compose requires nonempty `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB`. The migration and backend containers use these values to construct their internal database URL and percent-encode the credentials and database name. The backend connects to the internal Redis URL. The Next.js server receives the internal `BACKEND_API_URL` at runtime, and browsers use same-origin BFF routes.

For host development, NestJS uses `DATABASE_URL`, `REDIS_URL`, and `UPLOADS_DIR`. Prisma CLI uses `DATABASE_URL`. Both load `.env.docker` and preserve values already set in the process environment. The host frontend uses the server-only `BACKEND_API_URL` from its process environment or Next.js environment files such as `.env.local`.

| Compose volume  | Container mount            | Contents               |
| --------------- | -------------------------- | ---------------------- |
| `postgres_data` | `/var/lib/postgresql/data` | PostgreSQL data        |
| `redis_data`    | `/data`                    | Redis data and AOF     |
| `uploads_data`  | `/app/storage/uploads`     | Private uploaded files |

The same Compose project reuses these named volumes across restarts, container recreation, image rebuilds, and `down` followed by `up`. Use the same project name when starting and stopping the stack. `down -v` deletes all three volumes and their data.

Before replacing a backend container that still holds uploads in its writable layer, pause upload and deletion traffic. Back up PostgreSQL and export the contents of `/app/storage/uploads` from the old container to a private backup directory before running `down` or recreating the container. The new volume starts from the image directory and requires a separate restore of those files. Preserve their relative paths, make sure the backend's `node` user can read and write the restored files, and verify authenticated downloads before resuming traffic.

```bash
docker compose --env-file .env.docker -f docker-compose.yml down
```

The deployment sequence waits for healthy PostgreSQL and Redis, runs a fresh one-off migration container, then starts the backend and frontend in order. Both app containers have HTTP health checks. `GET /api/health` is liveness and `GET /api/health/ready` checks PostgreSQL and Redis. A failing readiness check returns 503; Compose reports unhealthy containers but does not automatically restart them. Both app images run in production mode. Session cookies retain `Secure`, so authentication over local HTTP depends on the client's loopback cookie behavior.

The migration command displays its output directly and runs even if an older migration container completed successfully. If it fails, both applications remain stopped. Correct the cause and rerun the entire sequence. A failed migration may require manual Prisma recovery; do not reset or delete volumes to bypass it. Back up persistent data before deployments. See the [backend instructions](backend/README.md#initialize-a-compose-database) for details. Running `up` directly does not stop already-running applications before migration.

## Run the Frontend in Docker

Build the image from the repository root:

```bash
docker build -t ai-knowledge-hub-frontend .
```

The build requires access to the npm registry and to `fonts.googleapis.com` and `fonts.gstatic.com`. Next.js downloads Geist and Geist Mono during the build and serves them as static assets at runtime. The build can run without a backend or a `BACKEND_API_URL` value.

Start the frontend with the backend API URL reachable from the container. With Docker Desktop on macOS, use `host.docker.internal` to reach a backend running on your Mac:

```bash
docker run --rm -p 127.0.0.1:3000:3000 \
  -e BACKEND_API_URL=http://host.docker.internal:3001/api \
  ai-knowledge-hub-frontend
```

Open http://localhost:3000. Set the server-only `BACKEND_API_URL` when starting each container, including the backend's `/api` prefix. The same image can use a different backend URL on each run.

### Local Development and Production Preview

Keep using `npm run dev` with `.env.local` for local development. For a local production preview, run the generated standalone server with its static assets:

```bash
npm run build
cp -R public .next/standalone/
cp -R .next/static .next/standalone/.next/
BACKEND_API_URL=http://localhost:3001/api HOSTNAME=127.0.0.1 PORT=3000 \
  node .next/standalone/server.js
```

Use the standalone command above for production previews. The Docker image already includes the static assets and starts the standalone server.

## Development Commands

Run frontend commands from the repository root.

| Command                | Purpose                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `npm run dev`          | Start the development server                                                            |
| `npm run build`        | Build the production application                                                        |
| `npm run start`        | Run the Next.js production CLI; use the standalone server above for production previews |
| `npm run lint`         | Run ESLint                                                                              |
| `npm run lint:fix`     | Fix supported ESLint issues                                                             |
| `npm run typecheck`    | Run TypeScript type checking                                                            |
| `npm run format`       | Format project files                                                                    |
| `npm run format:check` | Check project formatting                                                                |

Backend commands are documented in the [Backend README](backend/README.md).

Pre-commit checks use both applications' installed dependencies: staged frontend
files run through Prettier and ESLint, while staged backend files use backend
Prettier and type-aware Oxlint.

## Testing and Verification

The project uses static analysis, automated backend tests, and manual functional verification.

The commands below are available checks; they are selected according to the changes being verified and are not required for every change.

### Frontend

```bash
npm run lint
npm run typecheck
npm run build
```

### Backend

Run from `backend/`:

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

Backend testing includes unit tests and HTTP integration tests. External infrastructure dependencies are mocked where appropriate.

## Continuous Integration

GitHub Actions runs independent frontend, backend, and container jobs on pull requests targeting `main` and pushes to `main`. The frontend and backend jobs use Node.js 24.21.0 with npm 11.19.0 and install locked dependencies with `npm ci`. Application container images use Node.js 24.24.0 with bundled npm 11.21.3 and apply the available targeted Debian security updates during the image build.

The frontend job runs lint, formatting checks, typecheck, and a production build. The build receives a non-secret placeholder `BACKEND_API_URL`. The backend job generates Prisma Client, then runs lint, formatting checks, typecheck, unit tests, HTTP integration tests, and a production build. It uses a non-secret placeholder `DATABASE_URL` for Prisma generation. Unit tests and HTTP integration tests use mocks for PostgreSQL and Redis; the integration tests start an in-process NestJS test application, so CI does not require live PostgreSQL, Redis, or a separately running NestJS service. These checks do not validate connections to live infrastructure.

The container job builds the frontend, backend, and migration images, then starts the base Compose stack with disposable credentials and isolated project resources. It verifies migration completion, service health, and the frontend HTTP response. On failure it collects Compose status and logs, and it always attempts to remove the project's containers and volumes.

## Documentation

| Document                                                                              | Description                                               |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [Backend README](backend/README.md)                                                   | Backend architecture, configuration, API, and development |
| [Changelog](CHANGELOG.md)                                                             | Release history and notable changes                       |
| [Git Workflow](docs/GIT_WORKFLOW.md)                                                  | Branching, Pull Requests, review, and worktrees           |
| [Roadmap](docs/ROADMAP.md)                                                            | Development milestones and planned capabilities           |
| [GitHub Issues](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/issues) | Active tasks, priorities, and status                      |

## Development Approach

### AI-Assisted Development

Start with the approved task prompt and associated GitHub Issue when applicable, follow the root `AGENTS.md`, and load only task-relevant context. The scoped `src/AGENTS.md` and `backend/AGENTS.md` files define application rules; `.agents/skills/project-verification/SKILL.md` defines scoped checks and when prior results remain valid. The Git workflow documents session handoffs and baseline comparison.

GitHub Issues are the source of truth for active tasks, priorities, and status. The [Git workflow](docs/GIT_WORKFLOW.md) describes task-focused branches, Pull Requests, human review, and worktree use for isolated parallel development.

The project follows these principles:

- Incremental development and continuous verification.
- Clear separation of application and infrastructure responsibilities.
- Type-safe contracts and modular architecture.
- Server-side ownership of authentication, authorization, and sensitive operations.
- Maintainable solutions without unnecessary abstractions.
- Explicit documentation of architectural compromises and technical debt.

Development milestones include implementation, verification, documentation updates, and logical Git commits.

Project releases use Semantic Versioning and Git tags. Notable changes are recorded in the changelog.
