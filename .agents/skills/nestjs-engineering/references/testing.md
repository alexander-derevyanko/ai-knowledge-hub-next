# NestJS testing guidance

Load this reference when designing, implementing, or reviewing backend tests.
Follow backend instructions and the existing Vitest and Supertest patterns.
Select the smallest test boundary that can establish the behavior at issue;
do not substitute a mock assertion for an observable outcome.

## Choose the boundary

- For a pure transformation or a service rule, exercise the public behavior
  with controlled inputs. Stub external dependencies at their existing
  interfaces or injection tokens. Verify meaningful results and interactions,
  including a failure path when it changes the outcome.
- Use a Nest testing module when provider registration, lifecycle, injection, or
  collaboration between Nest components is material. A manually instantiated
  class does not establish that the production module can resolve it. Keep
  doubles explicit enough that a missing dependency does not go unnoticed.
- Use the existing HTTP integration patterns when the behavior depends on
  routing, validation, guards, filters, status codes, response bodies, cookies,
  or headers. Assert the contract visible to the client, including a negative
  case when relevant. A controller unit test alone does not exercise the HTTP
  pipeline.
- The repository's HTTP integration suite uses infrastructure test doubles.
  It does not prove real PostgreSQL, Redis, file storage, network, or deployment
  behavior. Report the actual boundary and any remaining infrastructure risk.

## Keep the test application representative

Creating a Nest test application does not automatically execute the production
bootstrap. Check that relevant global pipes, filters, middleware, prefixes,
and other configuration match the production path, using the project's
existing setup. A test that omits validation or authorization can pass while
the real request behaves differently.

Override only dependencies appropriate to the test's purpose. For security
tests, preserve the guard and membership behavior being tested; do not bypass
the control whose effect is the subject of the test. If an override does not
take effect, inspect the provider token and registration instead of assuming
the requested replacement is active. Avoid changing production registration
solely to make a test convenient without considering the actual design.

When configuration is read at module import time, arrange test configuration
before import using the existing test setup. Use only isolated test resources;
do not read secrets or touch persistent user data. Ensure concurrent tests do
not share mutable fixtures or infrastructure unless isolation is intentional
and demonstrable.

## Cases and lifecycle

- For DTO changes, distinguish omitted, undefined where applicable, null,
  invalid, and valid values according to the API contract. Exercise the
  configured validation pipeline when its behavior matters.
- For authorization, cover the intended user and organization as well as
  missing, forbidden, and cross-tenant access where relevant. Check that a
  denied operation does not perform the protected side effect.
- For health and readiness, model failure, timeout, and recovery where
  applicable. Verify cleanup or operation reuse when they are part of the
  behavior. Use controlled promises or clocks when possible rather than
  depending on wall-clock sleeps.
- Reset test doubles and state between cases as needed. Await asynchronous
  assertions and teardown; close Nest applications, connections, timers, and
  other resources created by the test. Do not stop unrelated processes.
- Prefer stable behavior assertions over implementation details or arbitrary
  call counts. Use call assertions when the interaction itself is a contract,
  such as ensuring a forbidden write never occurs.

Follow the project-verification skill for selecting and reporting commands.
Record which tests ran and whether dependencies were real or replaced; do not
describe a targeted test or mocked HTTP suite as full end-to-end coverage.
