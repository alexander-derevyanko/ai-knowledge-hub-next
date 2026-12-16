# AI Knowledge Hub — Development Roadmap

## Project Goal

Build a full-stack AI-powered knowledge workspace that combines document management, document processing, semantic search, retrieval-augmented generation, and AI-assisted workflows.

The project is developed incrementally with a focus on practical engineering experience, maintainable architecture, AI-assisted development, and production-oriented engineering practices.

## Current Release

[v0.5.0 — Application Foundation & Document Management](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/releases/tag/v0.5.0)

The first official release consolidates the functionality implemented during Week 1–5.

Detailed release history is maintained in [CHANGELOG.md](../CHANGELOG.md).

## Development Milestones

Milestones represent development phases rather than strict calendar deadlines.

| Milestone      | Focus                                              | Status      |
| -------------- | -------------------------------------------------- | ----------- |
| Week 1         | React and TypeScript Foundation                    | Completed   |
| Week 2         | Next.js App Router                                 | Completed   |
| Week 3         | NestJS, PostgreSQL, and Redis                      | Completed   |
| Week 4         | Frontend and Backend Integration                   | Completed   |
| Week 5         | Document Upload and Storage                        | Completed   |
| Intermediate   | Engineering Foundation and AI-Assisted Development | In Progress |
| Parallel Track | Frontend Redesign and Design System                | Planned     |
| Week 6         | Document Processing and Text Extraction            | Planned     |
| Week 7         | Background Jobs                                    | Planned     |
| Week 8         | Embeddings and Vector Search                       | Planned     |
| Week 9         | RAG Pipeline                                       | Planned     |
| Week 10        | AI Chat                                            | Planned     |
| Week 11        | Agents                                             | Planned     |
| Week 12        | MCP Integrations                                   | Planned     |
| Week 13        | Evaluation, Production, and Portfolio              | Planned     |

## Engineering Foundation and AI-Assisted Development

This intermediate milestone establishes the engineering practices, development tooling, and infrastructure required for the remaining project milestones.

It takes place after Week 5 and before Week 6.

Engineering Foundation is in progress. Blocks A and B are completed. Block C is in progress.

### A. AI-Assisted Development Setup — Completed

- [x] Study Codex capabilities and development workflows.
- [x] Establish repository-level agent instructions using `AGENTS.md`.
- [x] Introduce frontend and backend-specific instructions where necessary.
- [x] Establish context engineering practices.
- [x] Create reusable agent skills for recurring engineering tasks.
- [x] Define agent permissions, execution boundaries, and approval requirements.
- [x] Establish AI-assisted code review and verification practices.
- [x] Validate the setup through a small practical development task.
- [x] A.7 — Reduce repeated context loading and verification through task navigation, session handoffs, and baseline-based result reuse.

### B. Git Workflow and Continuous Integration — Completed

- [x] B.1 — Establish GitHub Flow with task-focused branches.
- [x] B.1 — Introduce Pull Requests and human review.
- [x] B.1 — Establish squash merging and Conventional Commits.
- [x] B.2 — Introduce GitHub Actions.
- [x] B.2 — Configure independent frontend and backend CI jobs.
- [x] B.2 — Automate lint, typecheck, tests, and builds.
- [x] B.2 — Configure reproducible dependency installation.
- [x] B.3 — Configure branch protection and required status checks.
- [x] B.3 — Validate the protected Pull Request and required-check workflow in practice.
- [x] B.4 — Practice Git worktrees for parallel development.

Existing release management practices remain in place.

### C. Full-stack Dockerization — In Progress

- [x] C.1 — Audit the current Dockerization setup and plan the rollout.
- [x] C.2 — Dockerize the backend with separate runtime and migration targets.
- [x] C.3 — Dockerize the frontend with a production-oriented multi-stage build.
- [x] C.4 — Run the complete stack with Docker Compose and internal service networking.
- [x] C.5 — Separate build-time and runtime configuration and persist PostgreSQL, Redis, and uploads.
- [x] C.6 — Establish migration and startup workflows with health and readiness checks.
- [x] C.7 — Verify container security and full-stack operation while preserving the local development workflow.
- [x] C.8 — Extend CI with container build and startup verification.

### D. Regression Testing Foundation

- Establish structured regression testing documentation.
- Define critical user journeys and acceptance criteria.
- Configure an isolated test environment.
- Introduce a minimal automated smoke and regression test suite.
- Evaluate Playwright for browser-based testing.
- Introduce integration testing against real infrastructure.
- Establish Codex-assisted regression verification workflows.
- Integrate automated checks into CI incrementally.

### E. Streaming Document Upload

- Study Node.js streams and streaming multipart processing.
- Replace in-memory file buffering with streaming file handling.
- Extend the storage abstraction to support streaming writes.
- Implement backpressure handling.
- Validate file content and enforce size limits during upload.
- Introduce upload progress tracking and cancellation.
- Propagate cancellation across application layers.
- Handle interrupted uploads and partial file cleanup.
- Preserve database and storage consistency.
- Extend automated test coverage.

Detailed implementation tasks and acceptance criteria are maintained in the [Technical Backlog](BACKLOG.md).

## Parallel Track — Frontend Redesign and Design System

The frontend redesign is an AI-assisted development track that may run in parallel with the main engineering milestones.

It begins after the initial agent setup, Git workflow, CI, and baseline regression scenarios are established.

### Design and User Experience

- Define the application's visual identity.
- Introduce consistent typography, colors, spacing, and design tokens.
- Establish a reusable design system.
- Modernize application layouts and navigation.
- Redesign authentication and document management interfaces.
- Improve responsive layouts and accessibility.
- Standardize loading, empty, error, and pending states.
- Introduce consistent theme support.
- Prepare the interface for future AI Chat functionality.

### Styling Architecture

- Evaluate and introduce Tailwind CSS.
- Introduce CSS Modules for component-scoped styling where appropriate.
- Introduce SCSS where it provides clear maintainability benefits.
- Establish clear responsibilities between styling technologies.
- Introduce consistent font management.
- Remove obsolete styling implementations during migration.

### Parallel Development Rules

- Perform redesign work in dedicated feature branches or worktrees.
- Preserve existing application behavior and API contracts.
- Coordinate changes to components shared with active functional development.
- Require automated verification and human review before merging.
- Avoid unrelated architectural changes during visual redesign.
- Update design and development documentation as conventions evolve.

## Upcoming Milestones

### Week 6 — Document Processing and Text Extraction

- Extract text from supported document formats.
- Introduce a document processing abstraction.
- Handle extraction failures.
- Implement document processing status transitions.
- Prepare extracted content for downstream processing.

### Week 7 — Background Jobs

- Introduce asynchronous job processing.
- Move document processing outside the upload request lifecycle.
- Implement retries and failure handling.
- Evaluate reliable file cleanup and reconciliation workflows.
- Extend containerized infrastructure and automated testing to support background workers.

### Week 8 — Embeddings and Vector Search

- Introduce document chunking.
- Generate embeddings.
- Store vector representations.
- Implement semantic similarity search.
- Preserve organization-scoped retrieval.

### Week 9 — RAG Pipeline

- Retrieve relevant document chunks.
- Build context for language models.
- Generate grounded responses.
- Introduce source attribution and retrieval evaluation.

### Week 10 — AI Chat

- Integrate the chat interface with the backend.
- Implement conversation management.
- Introduce streaming AI responses.
- Connect chat workflows to the RAG pipeline.
- Extend the established design system for AI-specific interactions.

### Week 11 — Agents

- Explore agent-based workflows.
- Introduce controlled tool usage.
- Implement multi-step task execution.
- Evaluate agent reliability and security.

### Week 12 — MCP Integrations

- Study the Model Context Protocol.
- Implement MCP-based integrations.
- Expose or consume tools and resources.
- Evaluate integration security and authorization.

### Week 13 — Evaluation, Production, and Portfolio

- Evaluate retrieval and AI response quality.
- Improve application observability.
- Strengthen production configuration and security.
- Extend CI with production-oriented verification.
- Introduce continuous delivery and deployment workflows.
- Evaluate release automation.
- Validate infrastructure reliability and recovery procedures.
- Prepare project documentation and portfolio presentation.

## Roadmap Maintenance

The roadmap defines the intended direction of the project.

Detailed technical debt and deferred engineering tasks are tracked in [BACKLOG.md](BACKLOG.md).

Completed release functionality is recorded in [CHANGELOG.md](../CHANGELOG.md).

Milestone scope and implementation order may be adjusted as architectural requirements and learning objectives evolve.

Development milestones and software release versions are tracked independently.

Engineering practices, infrastructure, and AI-assisted development workflows evolve incrementally alongside application functionality.
