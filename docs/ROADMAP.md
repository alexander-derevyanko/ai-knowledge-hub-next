# AI Knowledge Hub — Development Roadmap

## Project Goal

Build a full-stack AI-powered knowledge workspace that combines document management, document processing, semantic search, retrieval-augmented generation, and AI-assisted workflows.

The project is developed incrementally with a focus on practical engineering experience, maintainable architecture, and production-oriented development.

## Development Milestones

Milestones represent development phases rather than strict calendar deadlines.

| Milestone | Focus                                   | Status    |
| --------- | --------------------------------------- | --------- |
| Week 1    | React and TypeScript Foundation         | Completed |
| Week 2    | Next.js App Router                      | Completed |
| Week 3    | NestJS, PostgreSQL, and Redis           | Completed |
| Week 4    | Frontend and Backend Integration        | Completed |
| Week 5    | Document Upload and Storage             | Completed |
| Week 6    | Document Processing and Text Extraction | Planned   |
| Week 7    | Background Jobs                         | Planned   |
| Week 8    | Embeddings and Vector Search            | Planned   |
| Week 9    | RAG Pipeline                            | Planned   |
| Week 10   | AI Chat                                 | Planned   |
| Week 11   | Agents                                  | Planned   |
| Week 12   | MCP Integrations                        | Planned   |
| Week 13   | Evaluation, Production, and Portfolio   | Planned   |

## Intermediate Engineering Milestones

Technical improvements may be implemented between the main development milestones.

The next proposed engineering milestone is streaming document upload, including:

- Streaming multipart request processing.
- Streaming storage writes.
- Backpressure handling.
- Upload progress.
- Upload cancellation.
- Partial file cleanup.
- Database and storage consistency.

Detailed implementation tasks and acceptance criteria are maintained in the [Technical Backlog](BACKLOG.md).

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
- Introduce production-oriented configuration.
- Strengthen automated testing and deployment workflows.
- Prepare project documentation and portfolio presentation.

## Roadmap Maintenance

The roadmap defines the intended direction of the project.

Detailed technical debt and deferred engineering tasks are tracked in [BACKLOG.md](BACKLOG.md).

Completed release functionality is recorded in [CHANGELOG.md](../CHANGELOG.md).

Milestone scope and implementation order may be adjusted as architectural requirements and learning objectives evolve.

Development milestones and software release versions are tracked independently.
