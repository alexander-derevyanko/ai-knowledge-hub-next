---
name: nestjs-engineering
description: Implement, refactor, debug, or review NestJS backend behavior, including modules, controllers, providers, dependency injection, DTO validation, guards, sessions, authorization, tenant isolation, and health checks. Use when designing, implementing, or reviewing backend unit and HTTP integration tests. Skip for command-only verification.
---

# NestJS Engineering

Follow the root and backend instructions first. Check installed NestJS versions
and the relevant current official documentation before relying on framework
behavior. Use the existing application patterns and approval boundaries; do
not introduce a new authentication, persistence, observability, or testing
stack. When designing, implementing, or reviewing backend tests, read
[testing guidance](references/testing.md). Running existing tests alone does not require this reference.

## Modules and providers

- Group providers around the existing feature responsibilities. Register a
  provider in its owning module; export it and import that module where another
  module needs it. Avoid making providers global simply to bypass visibility
  problems. Examine existing modules before adding another boundary.
- Nest resolves constructor dependencies through runtime tokens and metadata.
  When Nest derives the token from constructor metadata, the injected class
  must be a runtime value, not a type-only import. With an explicit
  `@Inject(...)` token supplying runtime identity, a class or interface used
  only as the parameter type may be imported as a type. Interfaces have no
  runtime identity; follow existing explicit token and provider conventions.
- When injection fails, check the token, registration, imports and exports,
  circular dependencies, and emitted metadata. A unit test with a manually
  constructed service alone cannot prove the real module is wired correctly.
  Preserve ESM, NodeNext, relative .js imports, and the Express platform.
- Reuse the application's existing Prisma, Redis, storage, configuration, and
  other infrastructure providers. Keep resource ownership and cleanup clear.
  Do not replace infrastructure to make a local test easier.

## HTTP and application behavior

- Keep controllers concerned with HTTP input and response mapping; keep
  application rules in the appropriate services. Reuse guards, authenticated
  user context, organization resolution, and existing authorization checks.
  Do not accept a client-supplied ownership identifier as proof of access.
- Preserve DTO and global validation conventions. Decide separately whether a
  field can be omitted and whether it can be null. In class-validator,
  IsOptional skips validation for both undefined and null; if null must be
  rejected, use a suitable existing conditional validation pattern and cover
  the actual request behavior. Do not change a public contract without approval.
- Check the intended response status against the existing contract, including
  Nest's default status for POST routes. Use the appropriate existing exception
  and error response conventions; do not return internal errors, secrets, or
  database details to clients. Preserve headers and cookie behavior.
- Keep validation, business rules, tenant isolation, and authorization on the
  backend. Trace both successful and denied paths through data and file access.
  Preserve Redis-backed sessions and the project's current security settings.

## Review

Follow data from the request through validation, guard, controller, service,
and provider as relevant. Check that module wiring uses the correct runtime tokens, that
optional input behaves as specified, and that error and status behavior matches
the contract. For health or readiness work, consider dependency failures,
timeouts, recovery, and resource lifecycle without assuming a mocked test
establishes real infrastructure behavior. Use project-verification for application checks.
