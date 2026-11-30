# Tasks: Walks API

Plan: [`plan.md`](./plan.md) · Spec: [`spec/SPEC-walks-api.md`](../spec/SPEC-walks-api.md) · Issue: [moralesbang/wandr#36](https://github.com/moralesbang/wandr/issues/36)

Every task needs `bun run services` running. Acceptance tests are written to fail before the code, and named after their criterion.

## Task 1: The contract, `POST /api/walks` and `GET /api/walks/:walkId`

**Description:** The schemas of spec D1, the first owner-scoped queries, and the two routes that create a walk and read it back with its finds, route and link (spec D1, D3, D5). The routes are mounted in `app.ts` behind `requireSession`.

**Acceptance criteria:**
- [ ] AC1: `POST /api/walks` with a title and a `date` answers 201 with the `Walk`: the trimmed title, the same `date`, empty `finds` and `route`, `link: null`. The row belongs to the signed-in user.
- [ ] AC1: an empty or blank title gets 400 with "Give your walk a name."; a title over 120 characters gets "Keep the name under 120 characters."; a missing or invalid `date` (`2026-02-30`, `30/11/2026`) gets 400. None creates a row (`test.each`, one row per case).
- [ ] `GET /api/walks/:walkId` returns the walk with finds in the order added, route points by `seq`, and the link with its ends and `findIds`, all inserted straight into the database.
- [ ] An unknown UUID and a non-UUID `walkId` both get the `not_found` body.
- [ ] A test helper in `src/test/` inserts finds, route points and a link for a walk.

**Verification:**
- [ ] Acceptance tests in `apps/api/src/routes/walks.acceptance.test.ts` pass.
- [ ] `bun run codegen` updates `openapi.json` and `schema.gen.ts`, committed with the change.
- [ ] `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass.

**Dependencies:** None

**Files likely touched:**
- `packages/contract/src/walks.ts`, `packages/contract/src/index.ts`
- `apps/api/src/db/walks.ts`
- `apps/api/src/routes/walks.ts`, `apps/api/src/app.ts`
- `apps/api/src/test/journal-fixtures.ts`
- `apps/api/src/routes/walks.acceptance.test.ts`
- generated: `apps/api/openapi.json`, `apps/web/src/api/schema.gen.ts`

**Estimated scope:** Medium

## Task 2: The journal-wide tests

**Description:** `journal.acceptance.test.ts`, which reads `openapi.json` and checks every operation that declares the `session` scheme (spec D6). It covers `GET /api/auth/session` and Task 1's routes now, and every later route by construction.

**Acceptance criteria:**
- [ ] AC4: every session operation without a cookie gets 401 with the `unauthorized` body.
- [ ] AC5: account A has a walk with a find, a route point and a link. For every session operation with a path parameter, account B gets 404 with the body an unknown UUID gets, and A's walk reads back unchanged.
- [ ] The fixture table gives each operation its path parameters and a valid body; an operation missing from it fails the test with its method and path.

**Verification:**
- [ ] The test fails if `db/walks.ts`'s read drops its `user_id` filter (checked once by hand, then restored).
- [ ] `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass.

**Dependencies:** Task 1

**Files likely touched:**
- `apps/api/src/routes/journal.acceptance.test.ts`
- `apps/api/src/test/journal-fixtures.ts`

**Estimated scope:** Small

## Checkpoint: Core

- [ ] `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass
- [ ] `bun run codegen` leaves no diff

## Task 3: `GET /api/walks`

**Description:** The journal list of spec D2: only the user's walks, newest first, each with `findCount`, `hasLink` and `bounds`, in one query.

**Acceptance criteria:**
- [ ] AC2: the list holds only the signed-in user's walks; another account's walks never appear.
- [ ] AC2: walks come by `date` descending, then by creation descending on the same date.
- [ ] AC2: `findCount` counts the walk's finds; `hasLink` is true only with a link; `bounds` covers finds and route points together, and is `null` for a walk with neither.
- [ ] A user with no walks gets `[]`.

**Verification:**
- [ ] Acceptance tests for AC2 pass.
- [ ] `bun run codegen`, `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass.

**Dependencies:** Task 1

**Files likely touched:**
- `apps/api/src/db/walks.ts`
- `apps/api/src/routes/walks.ts`
- `apps/api/src/routes/walks.acceptance.test.ts`
- `apps/api/src/routes/journal.acceptance.test.ts` (fixture row)
- generated: `apps/api/openapi.json`, `apps/web/src/api/schema.gen.ts`

**Estimated scope:** Small

## Task 4: `PATCH` and `DELETE /api/walks/:walkId`

**Description:** Editing the title and the date, and deleting the walk with everything under it (spec D1, D3, D4), each in one owner-scoped statement.

**Acceptance criteria:**
- [ ] AC3: `PATCH` with a title, a `date` or both answers 200 with the updated `Walk`; the title is trimmed and validated as on create; an empty body changes nothing and answers 200.
- [ ] AC3: `DELETE` answers 204; the walk then gets 404, and no find, route point, link or `link_finds` row of it is left.
- [ ] Both routes join the fixture table, so AC4 and AC5 cover them.

**Verification:**
- [ ] Acceptance tests for AC3 pass, and the journal-wide tests still do.
- [ ] `bun run codegen`, `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass.

**Dependencies:** Task 2

**Files likely touched:**
- `apps/api/src/db/walks.ts`
- `apps/api/src/routes/walks.ts`
- `apps/api/src/routes/walks.acceptance.test.ts`
- `apps/api/src/routes/journal.acceptance.test.ts` (fixture rows)
- generated: `apps/api/openapi.json`, `apps/web/src/api/schema.gen.ts`

**Estimated scope:** Small

## Checkpoint: Complete

- [ ] `turbo run lint typecheck test build` passes and `bun run codegen` leaves no diff
- [ ] AC1–AC5 pass; the spec's success criteria hold
- [ ] Ready for review
