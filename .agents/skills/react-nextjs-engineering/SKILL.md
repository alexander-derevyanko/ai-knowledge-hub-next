---
name: react-nextjs-engineering
description: Implement, refactor, debug, or review React and Next.js App Router behavior, including components, hooks, state, effects, rendering, hydration, async races, Server and Client Components, accessibility, BFF Route Handlers, and session forwarding. Use for frontend regression design and review. Skip for documentation-only or command-only verification.
---

# React and Next.js Engineering

Follow root and frontend instructions, including the installed Next.js
documentation for the feature being changed. Preserve the current frontend
organization, styling, state management, BFF, server-only API client, session
handling, and authorization boundaries. Use existing components and utilities
when their responsibilities fit. Framework features do not override approval
requirements for architectural or contract changes.

## Components and state

- Compose components around understandable UI responsibilities. Keep related
  logic together and extract a component or hook when it has a meaningful
  purpose, not simply to reduce line count. Keep component identity stable:
  defining a component inside another render can remount it and lose focus,
  local state, or DOM state.
- Render must be pure: do not mutate props or state, perform external side
  effects, or rely on changes to shared mutable values during rendering. Let
  React invoke components. Call Hooks at the top level of components or custom
  Hooks, in the same order on every render.
- Derive display values from existing props and state during rendering when
  practical. Put user-triggered work in the event handler that knows what
  happened. Use an Effect to synchronize with an external system, not to copy
  derivable values into state.
- For an Effect, include the reactive dependencies it uses and undo subscriptions,
  timers, or other resources in cleanup. Handle async races: an older request
  must not overwrite newer state or update a no-longer-relevant view. Cancel
  work where supported, or ignore stale results while handling failures.
- When an update depends on previous state, consider the functional updater
  form so queued updates use the correct prior value. Do not mutate existing
  state. Preserve user input and intentional state across ordinary rerenders
  and navigation where the existing experience requires it.

## Server and client

- Prefer Server Components by default; place Client Component boundaries around
  interactivity, browser APIs, or client state. A client boundary brings its
  imported modules into the client graph. Keep server-only configuration,
  credentials, and backend clients out of it.
- Browser calls use the existing same-origin BFF Route Handlers; server-side
  application code uses the existing server-only NestJS client directly.
  Preserve cookie forwarding and response headers. Do not move backend
  authorization or tenant isolation into the frontend.
- Pass only needed, serializable data across the server/client boundary.
  Treat serialized props as visible to the browser. Do not put request, user,
  or tenant data into mutable module-level state shared by server requests.
  Never introduce cross-request caching of authenticated or tenant data without
  an approved isolation and invalidation design.
- Follow existing caching policies and the frontend instructions for approval
  requirements. Consult current version-specific documentation for framework behavior.

## Rendering and performance

- Identify genuine dependencies between requests. Start independent work
  concurrently when safe, but preserve authorization, error handling, resource
  limits, and required ordering. Avoid starting protected work before the
  checks it depends on. Do not fetch data on paths that do not use it.
- Use streaming and Suspense when they improve the actual loading experience:
  choose a meaningful boundary and accessible fallback, and consider errors,
  layout shifts, and content needed for the initial view. They are not a reason
  to restructure every page.
- Keep client JavaScript proportional to the interaction. For substantial
  rarely used client code, consider lazy loading after checking the installed
  Next.js guide and the effect on loading and accessibility. Avoid speculative
  optimizations and preserve the server/client boundary.
- Use memoization only when there is a concrete expensive computation or
  meaningful identity-sensitive behavior. Measure where practical and account
  for complexity and dependencies; a simple calculation rarely needs a cache.
- Ensure initial server output and the first client render agree. Handle
  browser-only data and nondeterministic values deliberately. Investigate
  hydration mismatches rather than suppressing warnings to hide defects.

## Review the user experience

Preserve semantic HTML, keyboard access, focus, labels, and responsive behavior.
Check loading, empty, error, and success states as well as ordinary interactions.
Look for stale async results, accidental remounts, missing cleanup, exposed data,
and avoidable request chains. Identify manual regression scenarios when
automated coverage cannot establish UI behavior. Use project-verification for
application checks.
