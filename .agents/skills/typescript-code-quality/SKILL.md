---
name: typescript-code-quality
description: Implement, refactor, debug, or review TypeScript code for clear contracts, type safety, runtime validation, type narrowing, async failure handling, maintainability, and proportionate abstractions. Pair with the relevant framework skill. Skip when only executing existing verification commands.
---

# TypeScript Code Quality

Use this skill with the applicable repository instructions. First understand the
requested behavior, existing conventions, and the boundaries of the change.
Treat this guidance as a way to make decisions, not a mandate to rewrite nearby
code. Public contracts, dependencies, architecture, and security remain subject
to the repository's approval rules.

## Make intent visible

- Choose names that express the role and domain meaning of values, operations,
  and types. Prefer precise, familiar terms over abbreviations or generic names.
  Use comments for constraints and reasons that are not evident from the code.
- Keep related decisions together. Give a function or component a coherent
  responsibility, but do not split a readable sequence into tiny wrappers
  merely to meet a rule. Extract a helper when it names a meaningful concept,
  reduces real duplication, or isolates a difficult decision.
- Make inputs, outputs, side effects, and important assumptions clear at the
  boundary. Use early returns when they make exceptional paths easier to follow.
  Keep control flow and data transformations straightforward.
- Reuse existing project types and utilities where their semantics match.
  Similar syntax alone does not establish that two concepts should share an
  abstraction; duplication can be preferable to coupling unrelated behavior.

## Model and narrow values

- Give values the narrowest useful type without making normal use cumbersome.
  Infer obvious local types; annotate boundaries where it clarifies a contract.
  Represent distinct states with a discriminated union when doing so prevents
  invalid combinations or makes branching explicit.
- Treat external or untrusted data as unknown until validated or narrowed.
  Static types do not validate a network response, request body, or stored data.
  Use the existing validation conventions at the appropriate boundary.
- Prefer control-flow narrowing and type guards to assertions. An assertion
  does not make a runtime condition true: use one only when an invariant is
  established elsewhere and its justification is clear. Avoid using any or
  non-null assertions to hide uncertainty.
- Distinguish missing, undefined, null, and empty values when the contract gives
  them different meanings. Avoid truthiness checks that accidentally discard
  valid zero, false, or empty-string values.
- Keep type-only imports distinct from values required at runtime. Framework
  reflection and dependency injection may need a class as a value; follow the
  relevant application skill before changing those imports.

## Handle failure and time

- Decide where failures should be handled or propagated. Catch errors only
  when the current layer can add useful context, recover, or translate them
  according to an existing boundary. Do not silently discard failures or expose
  sensitive internal details to callers.
- Await work whose result or failure matters. If work is intentionally detached,
  make its lifecycle and error handling explicit. Preserve cancellation, cleanup,
  ordering, and transaction or authorization guarantees when changing async code.
- Parallelize independent operations only when their ordering, resource usage,
  and failure semantics permit it. Do not start work before a required security
  check simply to reduce latency.

## Choose and review changes

Solve the observed problem with the smallest clear design. Share code when it
represents the same behavior. Add an interface or layer when current
responsibilities or dependencies justify it.

In review, trace normal and failure paths, boundary validation, type narrowing,
async ordering, and effects on existing callers. Check that names and abstractions
help a future reader understand the behavior. Limit changes to the agreed task;
record a separate concern rather than performing unrelated refactoring. Use
project-verification when application verification is needed.

## Project code style

Inspect representative nearby code and preserve its conventions. Use braces for
control-flow statements. Group related declarations and statements; separate
logical blocks and final returns from preceding operations with blank lines.
Avoid unrelated formatting.

Prettier formats syntax but does not infer logical blocks. The frontend uses
ESLint with eslint-config-prettier; the backend uses type-aware Oxlint. Neither
current configuration enforces this contextual spacing. ESLint can express
statement-padding rules, but fixed rules cannot reliably infer intent and can
conflict with formatting; the installed Oxlint rule list has no matching padding
rule. Review changed code for readability rather than adding a rule or dependency.

For example:

```ts
async function getProfile(userId: string): Promise<Profile | null> {
  const user = await usersService.findById(userId);

  if (!user) {
    return null;
  }

  const profile = toProfile(user);

  return profile;
}
```
