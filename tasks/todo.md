# Tasks: Accounts and sessions

Plan: [`plan.md`](./plan.md) · Spec: [`spec/SPEC-accounts-sessions.md`](../spec/SPEC-accounts-sessions.md) · Issue: [moralesbang/wandr#33](https://github.com/moralesbang/wandr/issues/33)

Every task needs `bun run services` running. Its acceptance tests go in `apps/api/src/routes/auth.acceptance.test.ts`, named after their criterion, and are written to fail before the code.

## Task 1: Test setup and session tokens

**Description:** The foundation the other tasks share: tables emptied before every API test, and the functions that create, validate, extend and delete a session (spec D3, D5). No route yet.

**Acceptance criteria:**
- [x] `resetDatabase()` truncates every table and runs before every test through `src/test/setup.ts` in `bunfig.toml`'s `preload`; the existing health tests still pass.
- [x] `createSession(userId)` returns a token of the form `id.secret`, each part 24 characters of lowercase base32, and stores only the secret's SHA-256 in hex.
- [x] `validateSession(token)` returns the user for a matching token, comparing hashes with `crypto.timingSafeEqual`; it returns nothing for a malformed token, an unknown ID, a wrong secret or an expired session, and deletes the expired row. It extends a session with under 15 days left to 30 days from now and reports that it did.

**Verification:**
- [x] Unit tests in `src/auth/session.test.ts`: the token format, and a wrong secret of the right length rejected (T-009: only what the acceptance tests can't reach easily).
- [x] `bun run --cwd apps/api test` and `bun run typecheck` pass.

**Dependencies:** None

**Files likely touched:**
- `apps/api/bunfig.toml`
- `apps/api/src/test/setup.ts`, `apps/api/src/test/reset-database.ts`
- `apps/api/src/auth/session.ts`, `apps/api/src/auth/session.test.ts`

**Estimated scope:** Medium

## Task 2: `GET /api/auth/session`, `requireSession` and `signInAs()`

**Description:** The first route behind a session, the middleware every journal route will use, the `session` security scheme on the OpenAPI document, and the helper that signs a test request in as a given user (spec D1, D5, D7).

**Acceptance criteria:**
- [x] AC5: with a valid cookie the route returns 200 `{ user: { email } }`; an expired or unknown session gets 401 with the `unauthorized` body; under 15 days left extends `expires_at` and sends the cookie again; 15 days or more left changes nothing and sends no cookie.
- [x] AC7: `signInAs(email?)` inserts a user and a session without hashing a password and returns `{ userId, cookie }`, usable as a `Cookie` header in `app.request()`.
- [x] `openapi.json` declares the `session` cookie security scheme and `GET /api/auth/session` requires it.

**Verification:**
- [x] Acceptance tests for AC5 and AC7 pass.
- [x] `bun run codegen` updates `openapi.json` and `schema.gen.ts`, committed with the change.
- [x] `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass.

**Dependencies:** Task 1

**Files likely touched:**
- `packages/contract/src/auth.ts`, `packages/contract/src/index.ts`
- `apps/api/src/auth/require-session.ts`, `apps/api/src/auth/cookie.ts`
- `apps/api/src/routes/auth.ts`, `apps/api/src/app.ts`
- `apps/api/src/test/sign-in-as.ts`
- generated: `apps/api/openapi.json`, `apps/web/src/api/schema.gen.ts`

**Estimated scope:** Medium (five hand-written files plus the generated ones)

## Checkpoint: Core

- [x] `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass
- [x] `bun run codegen` leaves no diff

## Task 3: Sign up

**Description:** `POST /api/auth/sign-up` with the `Credentials` schema, argon2id hashing and the error bodies of spec D2.

**Acceptance criteria:**
- [x] AC1: a valid email and an 8+ character password give 201 `{ user: { email } }` and a session cookie; the row's email is lowercase and its `password_hash` verifies with `Bun.password.verify` and is argon2id.
- [x] AC2: an email in use (in any letter case), a malformed email and a short password each give 400 with the issues of D2 and create no user and no session; a concurrent duplicate that hits the `unique` constraint gets the same "email in use" body.
- [x] AC4: `Set-Cookie` has `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` and a 30-day `Max-Age`; the stored `secret_hash` is the SHA-256 of the cookie's secret and the secret appears nowhere in the row.

**Verification:**
- [x] Acceptance tests for AC1, AC2 and AC4 pass.
- [x] `bun run codegen`, `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass.
- [x] Note how long the hashing tests take (plan risk 1): the API suite went from ~0.3 s to ~0.8 s with the six argon2id hashes; no tuning needed.

**Dependencies:** Task 2

**Files likely touched:**
- `packages/contract/src/auth.ts`
- `apps/api/src/auth/password.ts`
- `apps/api/src/routes/auth.ts`
- `apps/api/src/routes/auth.acceptance.test.ts`
- generated: `apps/api/openapi.json`, `apps/web/src/api/schema.gen.ts`

**Estimated scope:** Medium

## Task 4: Sign in

**Description:** `POST /api/auth/sign-in`, with one failure for an unknown email and a wrong password, the same in body and in code path (spec D2, D4).

**Acceptance criteria:**
- [x] AC3: a matching email (in any letter case) and password give 200 `{ user: { email } }` and a new session cookie, replacing any cookie already sent.
- [x] AC3: a wrong email and a wrong password give byte-identical 400 bodies with "That email and password don't match."; an unknown email still runs `Bun.password.verify` against the dummy hash.

**Verification:**
- [x] Acceptance tests for AC3 pass.
- [x] Review: no return before `verify` on the unknown-email path.
- [x] `bun run codegen`, `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass.

**Dependencies:** Task 3

**Files likely touched:**
- `apps/api/src/auth/password.ts`
- `apps/api/src/routes/auth.ts`
- `apps/api/src/routes/auth.acceptance.test.ts`
- generated: `apps/api/openapi.json`, `apps/web/src/api/schema.gen.ts`

**Estimated scope:** Small

## Task 5: Sign out

**Description:** `POST /api/auth/sign-out`, which always succeeds and clears the cookie (spec D4).

**Acceptance criteria:**
- [x] AC6: with a valid cookie it answers 204, deletes the session's row and clears the cookie; the same cookie then gets 401 from `GET /api/auth/session`.
- [x] With an expired, unknown or missing cookie it still answers 204 and clears the cookie.

**Verification:**
- [x] Acceptance tests for AC6 pass.
- [x] `bun run codegen`, `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass.

**Dependencies:** Task 2

**Files likely touched:**
- `apps/api/src/routes/auth.ts`
- `apps/api/src/routes/auth.acceptance.test.ts`
- generated: `apps/api/openapi.json`, `apps/web/src/api/schema.gen.ts`

**Estimated scope:** Small

## Checkpoint: Accounts

- [x] AC1–AC7 pass
- [x] `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass; `bun run codegen` leaves no diff
- [x] Review with the owner before AC8

## Task 6: Failed sign-in throttling

**Description:** The in-memory limiter of spec D6 on sign-in, the `too_many_requests` error code and the 429 response.

**Acceptance criteria:**
- [x] AC8: after 5 failed sign-ins for one email within 15 minutes, the next sign-in for that email, with the right password too, gets 429 with the `too_many_requests` body and a `Retry-After` header in seconds; an unknown email is throttled after 5 failures as well.
- [x] AC8: past the window's end (moved with the injected clock) sign-in works again; a successful sign-in before the fifth failure clears the count; 429 responses don't extend the window.
- [x] `resetDatabase()` also resets the limiter, so no test inherits another's failures; sign-in's 429 response is in `openapi.json`.

**Verification:**
- [x] Acceptance tests for AC8 pass, and AC1–AC7 still do.
- [x] `bun run codegen`, `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass.

**Dependencies:** Task 4

**Files likely touched:**
- `packages/contract/src/errors.ts`
- `apps/api/src/http/errors.ts`
- `apps/api/src/auth/sign-in-throttle.ts`
- `apps/api/src/routes/auth.ts`, `apps/api/src/test/reset-database.ts`
- `apps/api/src/routes/auth.acceptance.test.ts`
- generated: `apps/api/openapi.json`, `apps/web/src/api/schema.gen.ts`

**Estimated scope:** Medium

## Checkpoint: Complete

- [x] `turbo run lint typecheck test build` passes and `bun run codegen` leaves no diff
- [x] AC1–AC8 pass; the spec's success criteria hold
- [x] Ready for review (the API suite went from ~1.4 s to ~5.9 s with AC8's sign-ins, each an argon2id verify)
