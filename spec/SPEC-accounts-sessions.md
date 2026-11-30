# Spec: Accounts and sessions — V1

Status: implemented · Issue: [moralesbang/wandr#33](https://github.com/moralesbang/wandr/issues/33) · Scope: M1 ([`docs/02-mvp-scope.md` §6](../docs/02-mvp-scope.md#6-must-have))

The issue is the source for the objective, the acceptance criteria AC1–AC7 and what's out of scope; this spec doesn't restate them. It records what the issue and the docs leave open, and adds **AC8** (failed sign-in throttling), which extends the issue's scope at the owner's request.

The rules this work follows are already written and are not repeated here: sessions in [`docs/05-architecture.md` §9](../docs/05-architecture.md#9-accounts-and-sessions), owner scoping in §5.1, routes and errors in §7, [`knowledge/standards/api.md`](../knowledge/standards/api.md) and [`knowledge/standards/testing.md`](../knowledge/standards/testing.md).

## Decisions

### D1 — The contract

Schemas live in `packages/contract/src/auth.ts` and are exported from its index.

| Route | Request | Success | Errors |
| --- | --- | --- | --- |
| `POST /api/auth/sign-up` | `Credentials` | `201` `Session` + `Set-Cookie` | `400` |
| `POST /api/auth/sign-in` | `Credentials` | `200` `Session` + `Set-Cookie` | `400`, `429` |
| `POST /api/auth/sign-out` | — | `204` + clearing `Set-Cookie` | — |
| `GET /api/auth/session` | — | `200` `Session` | `401` |

- `Credentials` = `{ email, password }`. The email is trimmed and lowercased, then checked with `z.email()` (at most 254 characters). The password takes 8 to 256 characters; the upper bound keeps argon2 from hashing arbitrarily large input.
- `Session` = `{ user: { email } }`. The user's ID is not exposed: the SPA has no use for it.
- Error responses use the existing `ErrorBody`. `ErrorCode` gains `too_many_requests` (AC8).
- A cookie security scheme named `session` is registered on the OpenAPI document, and every route that requires a session declares `security: [{ session: [] }]`. `GET /api/auth/session` is the first; every journal route will be. This is how the ownership test (T-005) finds the journal routes in `openapi.json`.
- `openapi.json` and `apps/web/src/api/schema.gen.ts` are regenerated and committed (WS-005).

### D2 — Error bodies

Issue messages use the copy in [`docs/04-flows.md`](../docs/04-flows.md) verbatim, so the SPA can show them as they come.

| Case | Status | `issues` |
| --- | --- | --- |
| Email already in use (AC2), including a concurrent sign-up that hits the `unique` constraint | 400 | `[{ path: ['email'], message: "There's already an account with this email." }]` |
| Password under 8 characters (AC2) | 400 | `[{ path: ['password'], message: 'Use at least 8 characters.' }]` |
| Malformed email or other validation failure | 400 | The validation hook's issues, as today |
| Wrong email or wrong password on sign-in (AC3) | 400 | `[{ path: [], message: "That email and password don't match." }]`, byte-identical in both cases |
| Too many failed sign-ins (AC8) | 429 | No issues; `message: 'Too many attempts. Try again in a few minutes.'` and a `Retry-After` header |

Sign-up necessarily reveals that an email has an account; the flows require that message. Sign-in must not: an unknown email still runs `Bun.password.verify` against a fixed dummy hash, so both failures take the same time as well as returning the same body.

### D3 — Session tokens and the cookie

- The session ID and the secret are each 24 characters drawn from a lowercase base32 alphabet (120 bits of randomness), from `crypto.getRandomValues`.
- `secret_hash` stores the SHA-256 of the secret as hex. The lookup is by ID; the comparison uses `crypto.timingSafeEqual` on the decoded bytes (AC4).
- Cookie: name `session`, value `id.secret`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain`, `Max-Age` 30 days. `Secure` is set in every environment, as AC4 requires.
- Extending a session (AC5) updates `expires_at` to 30 days from now and sends the cookie again with a fresh `Max-Age`.
- An expired session that arrives with a request is deleted then, and the request gets 401.
- No migration: `users` and `sessions` already have every column this needs.

### D4 — Sign-in, sign-up and sign-out behavior

- Sign-in or sign-up while a session cookie is present starts a new session and replaces the cookie; the earlier session lives until it expires.
- Sign-out always answers 204 and clears the cookie (`Max-Age=0`). If the cookie names a valid session, its row is deleted (AC6). An expired or unknown cookie is not an error, so signing out never fails.
- `Bun.password.hash` runs with its argon2id defaults.

### D5 — The middleware

- `src/auth/` holds the session functions (create, validate, extend, delete), the password helpers and `requireSession`.
- `requireSession` validates the cookie, extends the session when due, and sets `c.var.userId`. Without a valid session it throws `HTTPException(401)`, which the existing error handler turns into the `unauthorized` body (API-011).
- Journal routes get the user only from `c.var.userId` and pass it to the owner-scoped functions in `db/` (API-003).
- `csrf()` already runs on `/api/*` (API-012); the auth writes rely on it and add nothing.
- The request logger already logs only method, path and status, so neither the cookie nor the password reaches the logs (API-014).

### D6 — AC8: failed sign-in throttling

> **AC8:** After 5 failed sign-ins for the same email within 15 minutes, further sign-ins for that email return 429 with `Retry-After` until the window ends, even with the right password. Unknown and existing emails are throttled alike, and a successful sign-in clears the email's count.

- The count is keyed by the submitted email after normalization, not by user, so the throttle itself doesn't reveal whether an account exists.
- A fixed 15-minute window starts at the first failure. Attempts rejected with 429 don't extend it.
- The counter lives in memory in the API process. That is enough because Railway runs a single replica (`.railway/railway.ts`); a deploy resets it.
- The limiter takes its clock as a parameter, so tests can move time without waiting, and exposes a reset for the test helpers.
- Keying by email lets someone lock a known address out for 15 minutes at a time. That's accepted for the MVP; see Deferred.

### D7 — Test helpers (AC7)

In `apps/api/src/test/`:

- `resetDatabase()` truncates every table (and resets the AC8 limiter) and runs before each API test, as T-004 requires. It doesn't exist yet.
- `signInAs(email?)` inserts a user and a session straight into the database, skipping argon2 for speed, and returns `{ userId, cookie }`, where `cookie` is ready for a `Cookie` header in `app.request()`.

The ownership test that walks `openapi.json` (T-005) is not written here: with no journal route yet it would pass without proving anything. It lands with the first walk route and relies on D1's security scheme to find the journal routes.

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
packages/contract/src/auth.ts          Credentials, Session
packages/contract/src/errors.ts        ErrorCode gains too_many_requests
apps/api/src/auth/                     sessions, passwords, requireSession, the AC8 limiter
apps/api/src/routes/auth.ts            the four routes
apps/api/src/http/errors.ts            429 joins the codes and messages
apps/api/src/app.ts                    mounts the auth routes, registers the security scheme
apps/api/src/test/                     resetDatabase, signInAs
apps/api/openapi.json                  regenerated
apps/web/src/api/schema.gen.ts         regenerated
```

## Testing

- `apps/api/src/routes/auth.acceptance.test.ts` holds one test per acceptance criterion, AC1–AC8, named after it, through `app.request()` against the real database (T-002, T-004).
- AC5 is tested on `GET /api/auth/session`, the only route that requires a session so far, by moving `expires_at` in the database: expired → 401, unknown → 401, under 15 days left → extended and the cookie sent again, 15 days or more left → untouched.
- AC4 is checked through the `Set-Cookie` attributes and the stored row: `secret_hash` is the SHA-256 of the cookie's secret, and the secret itself appears nowhere in the row.
- AC8 uses the limiter's injected clock to cross the 15-minute boundary.
- Unit tests only where acceptance tests can't reach without strain: the token format and the constant-time comparison (T-009, T-010).

## Boundaries

- **Always:** follow the API and testing standards; regenerate and commit the generated files; keep secrets, cookies and passwords out of logs and error messages.
- **Ask first:** a schema change or a migration; a new dependency (none is expected: `Bun.password`, Web Crypto and Hono's cookie helpers cover it); a new environment variable.
- **Never:** store or log a session secret or a password in plain text; return 403; let sign-in tell an unknown email from a wrong password, by body, status or timing.

## Success criteria

- AC1–AC7 from the issue and AC8 above pass as acceptance tests.
- `turbo run lint typecheck test build` passes, and the generated files match the code.
- `openapi.json` declares the four routes, the `session` security scheme on `GET /api/auth/session`, and the 429 response on sign-in.

## Out of scope (deferred)

- Everything the issue lists as out of scope.
- Throttling keyed by IP, or a shared store such as a database table: needed once there's more than one replica or the email-keyed lockout gets abused. A trustworthy client IP behind Railway's proxy needs checking first.
- Throttling sign-up: sign-up reveals whether an email is taken by design, so a throttle there would mostly slow enumeration down.
- Deleting expired sessions in bulk: rows go when they're next presented or signed out; a periodic cleanup can wait.

## Open questions

- **WebKit and `Secure` on `http://localhost`.** The Playwright suite runs WebKit against `http://localhost:3100`. WebKit may not keep a `Secure` cookie from an `http` origin, which would break sign-in in the end-to-end tests. This issue isn't affected, since its tests use `app.request()`. Verify it before the Sign in and Sign up screens issue, and choose between serving the end-to-end tests over HTTPS and relaxing `Secure` outside production.
