# Frontend Agent Instructions

## Next.js and React

- Use `react-nextjs-engineering` for React and Next.js implementation, debugging, review, and regression test design or review. Command-only verification does not require this skill.
- Follow the Next.js version-specific instructions in the root `AGENTS.md`.
- Consult the relevant installed Next.js documentation before changing framework-specific behavior.
- Use the App Router and preserve existing routing conventions.
- Prefer Server Components by default. Use Client Components when interactivity, browser APIs, or client-side state require them.
- Keep client boundaries as narrow as practical.
- Do not expose server-only modules, configuration, or secrets to client-side code.
- Follow existing caching policies. Obtain explicit approval before introducing Server Actions, a new caching strategy, SWR, React Compiler, or a new dependency. Cross-request caching of authenticated or tenant data requires an approved isolation and invalidation design.

## Application Structure

- `src/app/` — routes, layouts, pages, and Route Handlers.
- `src/features/` — feature-specific components, API integration, types, and logic.
- `src/shared/` — reusable application-wide components, utilities, constants, and types.

Keep feature-specific code within its feature. Move code to `shared/` when it has genuine cross-feature responsibilities.

Follow existing import aliases and module conventions.

## Backend Integration

- Browser requests must use explicit same-origin BFF Route Handlers.
- Server-side application code must communicate directly with NestJS through the existing server-only HTTP client.
- Server Components must not call the application's own BFF endpoints.
- Preserve session cookie forwarding and relevant response headers.
- Keep `BACKEND_API_URL` server-only.
- Do not duplicate backend business logic or authorization rules in the frontend.
- Reuse existing API clients, error handling, types, and mapping utilities.

## Components and Styling

- Prefer focused, reusable components with explicit responsibilities.
- Follow existing form, state management, and error handling patterns.
- Reuse existing UI components and utilities before introducing new ones.
- Preserve accessibility, keyboard interaction, and responsive behavior.
- Preserve loading, empty, error, and success states when modifying existing features.
- Follow the current styling approach unless a styling migration is explicitly requested.
- Do not introduce styling frameworks or perform unrelated visual redesigns.

## Verification

Run frontend verification commands from the repository root.

Use the available scripts in the root `package.json`. The Playwright browser suite and its prerequisites are documented in [testing guidance](../docs/TESTING.md); follow [project-verification](../.agents/skills/project-verification/SKILL.md) when selecting checks.

For UI changes, verify relevant scenarios in a browser, including those automated checks do not cover.
