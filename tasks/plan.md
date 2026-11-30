# Implementation Plan: Accounts and sessions

Source spec: [`spec/SPEC-accounts-sessions.md`](../spec/SPEC-accounts-sessions.md) · Issue: [moralesbang/wandr#33](https://github.com/moralesbang/wandr/issues/33)

## Overview

The four `/api/auth/*` routes, the `requireSession` middleware and the test helpers every later journal route will use, plus failed sign-in throttling (AC8). API and contract only; the SPA gets regenerated types and nothing else. No migration.

## Architecture decisions

The spec's D1–D7 hold. This plan adds only how the work is ordered and tested:

- **The session core comes first and is tested through a route.** `GET /api/auth/session` is the smallest route that exercises create, validate, extend and expire, so it lands with the core and `signInAs()`. Sign-up, sign-in and sign-out then build on a core that's already proven.
- **Every test starts from empty tables through the preload.** `src/test/setup.ts` joins `bunfig.toml`'s `preload` and registers `beforeEach(resetDatabase)`, so no test file can forget it (T-004). `bun test` runs files one after another in one process, so a shared `wandr_test` database is safe.
- **Session expiry is tested through the database, the limiter through its clock.** AC5 tests rewrite `expires_at`; the session code reads `Date.now()` and takes no clock. Only the AC8 limiter takes a clock parameter, because its state isn't in the database.
- **Acceptance tests before code, per slice.** Each task writes its criteria's tests in `apps/api/src/routes/auth.acceptance.test.ts` first and watches them fail, then implements. That follows the repository's `test(#N)` then `feat` pattern, one slice at a time instead of all at once.
- **Codegen runs in every task that changes the contract**, so `openapi.json` and `schema.gen.ts` never lag behind (WS-005).

## Task list

Details, acceptance criteria and verification for each task are in [`todo.md`](./todo.md).

### Phase 1: The session core
- [x] Task 1: Test setup and session tokens
- [x] Task 2: `GET /api/auth/session`, `requireSession` and `signInAs()` (AC5, AC7)

### Checkpoint: Core
- [x] `bun run --cwd apps/api test`, `bun run typecheck` and `bun run lint` pass; generated files are current

### Phase 2: Accounts
- [x] Task 3: Sign up (AC1, AC2, AC4)
- [x] Task 4: Sign in (AC3)
- [ ] Task 5: Sign out (AC6)

### Checkpoint: Accounts
- [ ] AC1–AC7 pass; review with the owner before AC8

### Phase 3: Throttling
- [ ] Task 6: Failed sign-in throttling (AC8)

### Checkpoint: Complete
- [ ] `turbo run lint typecheck test build` passes and `bun run codegen` leaves no diff
- [ ] AC1–AC8 pass; the spec's success criteria hold

## Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| argon2id at its defaults makes the sign-up and sign-in tests slow | Low | `signInAs()` skips hashing; only the tests of AC1–AC3 and AC8 hash. Measure after Task 3 before tuning anything. |
| The two sign-in failures (unknown email, wrong password) drift apart in timing | Medium | One code path: unknown emails verify against a fixed dummy hash. Timing isn't asserted in a test (flaky); the review checks there's no early return before `verify`. |
| Hono's cookie helper writes different attributes from what AC4 expects | Low | AC4's test parses `Set-Cookie` and asserts each attribute, `Max-Age` included. |
| A concurrent sign-up slips past the "email in use" check | Low | The `unique` violation maps to the same 400 (D2); a test inserts the user between the check and the insert, or calls the insert twice. |
| WebKit doesn't keep a `Secure` cookie from `http://localhost` | Medium, for the next issue | Not this issue's: its tests use `app.request()`. Left as the spec's open question for the Sign in and Sign up screens. |

## Parallelization

Tasks 1–2 are sequential and everything depends on them. Tasks 3–5 all write `routes/auth.ts` and the same acceptance file, so they stay sequential too. Task 6 needs Task 4. The work runs in one session.

## Open questions

None beyond the spec's.
