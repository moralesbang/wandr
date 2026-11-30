# Spec: Walks API — V1

Status: draft · Issue: [moralesbang/wandr#36](https://github.com/moralesbang/wandr/issues/36) · Epic: [#35](https://github.com/moralesbang/wandr/issues/35) · Scope: M2 ([`docs/02-mvp-scope.md` §6](../docs/02-mvp-scope.md#6-must-have))

The issue is the source for the objective, the acceptance criteria AC1–AC5 and what's out of scope; this spec doesn't restate them. It records what the issue and the docs leave open.

The rules this work follows are already written and are not repeated here: owner scoping in [`docs/05-architecture.md` §5.1](../docs/05-architecture.md#51-journal-access-is-scoped-by-owner), the data model in §6, routes and errors in §7, [`knowledge/standards/api.md`](../knowledge/standards/api.md) and [`knowledge/standards/testing.md`](../knowledge/standards/testing.md). The session, `requireSession` and the test helpers come from [`SPEC-accounts-sessions`](./SPEC-accounts-sessions.md).

## Decisions

### D1 — The contract

Schemas live in `packages/contract/src/walks.ts` and are exported from its index. Every route declares `security: [{ session: [] }]` and runs `requireSession`.

| Route | Request | Success | Errors |
| --- | --- | --- | --- |
| `GET /api/walks` | — | `200` `WalkSummary[]` | `401` |
| `POST /api/walks` | `NewWalk` | `201` `Walk` | `400`, `401` |
| `GET /api/walks/:walkId` | — | `200` `Walk` | `401`, `404` |
| `PATCH /api/walks/:walkId` | `WalkChanges` | `200` `Walk` | `400`, `401`, `404` |
| `DELETE /api/walks/:walkId` | — | `204` | `401`, `404` |

- `NewWalk` = `{ title, walkedOn }`.
  - `title`: trimmed, then 1 to 120 characters. Empty after trimming gets `"Give your walk a name."`, the copy in [`docs/04-flows.md` §4](../docs/04-flows.md#4-states-and-microcopy).
  - `walkedOn`: a calendar date as `YYYY-MM-DD` (`z.iso.date()`), required. "Defaults to today" is the SPA's job: only the browser knows the walker's today (see D5).
- `WalkChanges` = `{ title?, walkedOn? }` with the same rules. An empty object is valid and changes nothing.
- `Walk` = `{ id, title, walkedOn, finds, route, link }`:
  - `finds`: `Find[]` in the order they were added (`created_at`, then `id`). `Find` = `{ id, lat, lng, note, photoId }`, with `note` and `photoId` nullable. The schema lives here because the walk returns it; [#38](https://github.com/moralesbang/wandr/issues/38) reuses it for its routes.
  - `route`: `RoutePoint[]` ordered by `seq`. `RoutePoint` = `{ id, lat, lng }`. Empty until E4.
  - `link`: `Link | null`. `Link` = `{ token, startPointId, endPointId, findIds }`, the ends nullable. `null` until E6, which may add fields to it.
- `WalkSummary` = `{ id, title, walkedOn, findCount, hasLink, bounds }`. `bounds` = `{ south, west, north, east } | null`: the smallest box around the walk's finds and route points, `null` when it has neither.
- POST and PATCH answer with the whole `Walk`, so the SPA can put the response in its cache without another request.
- `openapi.json` and `apps/web/src/api/schema.gen.ts` are regenerated and committed (WS-005).

### D2 — The list's order and bounds (AC2)

- Order: `walked_on` descending, then `created_at` descending, then `id` descending, so the order is stable even for two walks created in the same instant.
- `findCount`, `hasLink` and `bounds` come from the same query as the list, with subqueries or joins on `finds`, `route_points` and `links`. No N+1.
- Bounds take min and max of `lat` and `lng` over the walk's finds and route points together. A walk that crosses the antimeridian gets a box that spans the world the long way round; accepted for the MVP.
- No pagination: a walker's journal stays in the hundreds of walks at most for the MVP.

### D3 — Missing, not yours and malformed are the same 404 (AC5)

- Every query in `db/walks.ts` takes `userId` and filters by it in the same statement (API-003). `PATCH` and `DELETE` are a single `update … where id and user_id` / `delete … where id and user_id`; no rows affected means 404.
- A `walkId` that isn't a UUID gets the same 404 as an unknown one, not a 400: the param is declared as a plain string, and the `db/` functions answer `null` for a non-UUID without querying (Postgres would otherwise raise on the cast). A probe can't tell a malformed ID from someone else's.

### D4 — Deleting a walk (AC3)

The existing `on delete cascade` foreign keys remove its finds, route points, link and `link_finds` rows; the route issues a single delete. Photo files stay in the bucket, as the issue scopes out. No migration.

### D5 — Dates

`walked_on` stays a Postgres `date` and travels as the `YYYY-MM-DD` string Drizzle already returns, never as a `Date`, so no time zone can move it by a day. The API accepts any valid date, past or future.

### D6 — The ownership and session tests walk `openapi.json` (AC4, AC5, T-005, T-006)

This is the first journal route, so the ownership test that the accounts spec deferred lands here, in `apps/api/src/routes/journal.acceptance.test.ts`:

- **AC4:** for every operation in `openapi.json` that declares the `session` scheme, a request without a cookie gets 401 with the `unauthorized` body.
- **AC5:** account A creates a walk with a find, a route point and a link (inserted straight into the database where no route exists yet). For every operation that declares the `session` scheme and has a path parameter, account B gets 404 with the body an unknown UUID gets. Afterwards A's walk is unchanged.
- The test keeps a fixture table: for each operation, the path parameters drawn from A's data and a valid request body. An operation missing from the table fails the test, so a new route can't skip it (T-006).

## Commands

```
Services:   bun run services
API tests:  bun run --cwd apps/api test
Codegen:    bun run codegen
Typecheck:  bun run typecheck
Lint:       bun run lint
Format:     bun run format:check
```

## Files

```
packages/contract/src/walks.ts                  NewWalk, WalkChanges, Walk, WalkSummary, Find, RoutePoint, Link
packages/contract/src/index.ts                  exports them
apps/api/src/db/walks.ts                        the owner-scoped queries
apps/api/src/routes/walks.ts                    the five routes
apps/api/src/app.ts                             mounts them
apps/api/src/routes/walks.acceptance.test.ts    AC1–AC3
apps/api/src/routes/journal.acceptance.test.ts  AC4, AC5 for every journal route
apps/api/openapi.json                           regenerated
apps/web/src/api/schema.gen.ts                  regenerated
```

## Testing

- `walks.acceptance.test.ts` holds AC1–AC3 through `app.request()` against the real database (T-002, T-004): validation of title and date (`test.each`, one row per case), the list's order with ties on date, `findCount`, `hasLink` and `bounds` with finds and route points inserted directly, PATCH of each field, and DELETE leaving no finds, points, link or `link_finds` rows behind.
- `journal.acceptance.test.ts` holds AC4 and AC5 for every journal route (D6).
- No unit tests are expected: everything is reachable through the routes (T-009, T-010).
- DELETE requests in tests send `Sec-Fetch-Site: same-origin`, as DEC-API-008 explains.

## Boundaries

- **Always:** filter every journal query by `userId` in `db/`; regenerate and commit the generated files; keep note text out of logs and error messages.
- **Ask first:** a schema change or a migration (none expected); a new dependency (none expected); changing the shape of `Find`, `RoutePoint` or `Link` beyond what D1 says.
- **Never:** return 403; query a journal table from a route handler; let a response tell someone else's walk from a missing one.

## Success criteria

- AC1–AC5 pass as acceptance tests, and the ownership test reaches every journal route in `openapi.json`.
- `turbo run lint typecheck test build` passes, and the generated files match the code.
- `openapi.json` declares the five routes with the `session` scheme.

## Out of scope (deferred)

- Everything the issue lists as out of scope.
- The finds routes (#38), the route (E4) and links (E6): this issue only reads their tables.
- Pagination and search of the journal.

## Open questions

- **Title length.** 120 characters is a guess with no copy for it in the flows; the message would be `"Keep the name under 120 characters."` unless you prefer another limit or wording.
- **Field name.** `walkedOn` mirrors the column. `date` would be shorter for the SPA; say if you prefer it.
