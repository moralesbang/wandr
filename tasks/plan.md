# Implementation Plan: Walks API

Source spec: [`spec/SPEC-walks-api.md`](../spec/SPEC-walks-api.md) · Issue: [moralesbang/wandr#36](https://github.com/moralesbang/wandr/issues/36) · Epic: [#35](https://github.com/moralesbang/wandr/issues/35)

## Overview

The five `/api/walks` routes behind `requireSession`, their contract in `packages/contract`, the owner-scoped queries in `db/walks.ts`, and the two journal-wide tests that walk `openapi.json`: 401 without a session (AC4) and 404 for someone else's resource (AC5, T-005). API and contract only; the SPA gets regenerated types and nothing else. No migration.

## Architecture decisions

The spec's D1–D6 hold. This plan adds only how the work is ordered and tested:

- **Create and read come first, as one slice.** `POST /api/walks` and `GET /api/walks/:walkId` land together with the whole contract, so the `Walk` shape (finds, route, link) is proven before anything builds on it, and every later test can create its walk through the API.
- **The journal-wide tests land second, before more routes.** Once there is one route with a path parameter, `journal.acceptance.test.ts` can prove AC4 and AC5 for real. Every later task then has to add its operation to the fixture table, or that test fails (T-006).
- **Data the API can't write yet is inserted straight into the database.** Finds, route points, links and `link_finds` rows go in through Drizzle in the tests, for the detail's shape, the list's counts and bounds, the cascade on delete and the ownership fixtures. A small helper in `src/test/` keeps those inserts in one place for #38 and later issues to reuse.
- **Acceptance tests before code, per slice.** Each task writes its criteria's tests first and watches them fail, then implements, following the repository's `test(#N)` then `feat` pattern.
- **Codegen runs in every task that changes the contract**, so `openapi.json` and `schema.gen.ts` never lag behind (WS-005).

## Task list

Details, acceptance criteria and verification for each task are in [`todo.md`](./todo.md).

### Phase 1: Create, read and the journal guards
- [ ] Task 1: The contract, `POST /api/walks` and `GET /api/walks/:walkId` (AC1)
- [ ] Task 2: The journal-wide tests: 401 without a session and 404 across accounts (AC4, AC5)

### Checkpoint: Core
- [ ] `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass; `bun run codegen` leaves no diff

### Phase 2: The journal and changes
- [ ] Task 3: `GET /api/walks`, ordered, with counts, link flag and bounds (AC2)
- [ ] Task 4: `PATCH` and `DELETE /api/walks/:walkId` (AC3)

### Checkpoint: Complete
- [ ] `turbo run lint typecheck test build` passes and `bun run codegen` leaves no diff
- [ ] AC1–AC5 pass; the spec's success criteria hold; review with the owner

## Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Hono validates the body before the handler runs, so B's `PATCH` with a bad body would get 400, not 404, and hide an ownership bug | Medium | The fixture table gives every operation a valid body, so AC5 always reaches the handler. |
| The list query with counts, link and bounds grows into an N+1 or a slow join | Low | One query with correlated subqueries (D2); the test checks results, the review checks there's a single statement. |
| A non-UUID `walkId` reaches Postgres and raises a 500 instead of 404 | Medium | `db/walks.ts` checks the format first (D3); AC5's test includes a malformed ID beside an unknown one. |
| `$onUpdate` on `updated_at` or an empty `set` makes an empty PATCH throw | Low | An empty `WalkChanges` skips the update and reads the walk instead; a test row covers it. |
| `date` renames `walked_on` and the mapping slips somewhere | Low | The mapping lives only in `db/walks.ts`; the acceptance tests read `date` from responses only. |

## Parallelization

Task 1 comes first and everything depends on it. Task 2 needs a route with a path parameter, so it follows Task 1. Tasks 3 and 4 both touch `routes/walks.ts` and `db/walks.ts`, so they stay sequential. The work runs in one session.

## Open questions

None beyond the spec's.
