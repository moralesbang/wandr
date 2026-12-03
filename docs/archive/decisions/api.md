# Decisions — API

Entries `DEC-API-*`, in the format of the [README](README.md#entries).

### DEC-API-001 — An unknown `/api` path gets the API's 404

`apps/api/src/app.ts`

In production the SPA's files are mounted after the API, and every path they don't serve gets `index.html` with a 200. Without a catch-all under `/api/*`, a request to a path the API doesn't have would get that HTML where the SPA's client expects JSON. The catch-all throws 404, so the error handler answers with the same body as any other 404 (API-004).

### DEC-API-002 — The session cookie is cleared with the attributes it was set with

`apps/api/src/auth/cookie.ts`

A browser finds the cookie a `Set-Cookie` replaces by its name, `Path` and `Domain`. A clearing cookie sent with other attributes than the session cookie's could leave the session cookie in place. Clearing reuses the attributes it was set with, so the two can't drift apart.

### DEC-API-003 — The session tests insert the same email every time

`apps/api/src/auth/session.test.ts`

`users.email` is unique, so a second insert of the same email fails unless every test starts from empty tables. Using one email in every session test makes these tests prove that the preload's `resetDatabase` runs (T-004), without a test of its own.

### DEC-API-004 — Sign-out deletes a session only when its secret matches

`apps/api/src/auth/session.ts`

The session ID only finds the row; the secret is what proves the token. If sign-out deleted by ID alone, anyone holding a session's ID could end it. The secret is checked first, whether the session has expired or not, and any other token is a no-op, so signing out never fails.

### DEC-API-005 — Hashed build files are kept for a year; everything else is revalidated

`apps/api/src/http/cache-control.ts`

Vite names every file it builds under `assets/` after a hash of its content, so a name never points to other content and the browser can keep the file without asking again (`immutable`, one year). `index.html` and the files beside it keep their names across deploys, and `index.html` names the hashed files of the build it belongs to. A kept copy would load the previous build, so they are revalidated on every load (`no-cache`).

### DEC-API-006 — An unexpected error is logged without its message

`apps/api/src/http/errors.ts`

A database driver's error message can quote the values of the query that failed: an email, a password hash, a note's text. Logs hold none of these (API-014), so the error handler logs the error's name and its stack frames, and drops the message.

### DEC-API-007 — Token paths are matched ignoring case and repeated slashes

`apps/api/src/http/redact-path.ts`

The SPA's router opens the shared page for `/S/<token>` and `//s/<token>` as well as `/s/<token>`. A redaction that matched only the exact spelling would let those paths, and their tokens, reach the log (API-014).

### DEC-API-008 — Sign-out test requests send `Sec-Fetch-Site`

`apps/api/src/routes/auth.acceptance.test.ts`

Sign-out has no body, so its request has no `Content-Type`. Hono's `csrf()` treats a write without one as `text/plain`, a type a cross-site form can send, and lets it through only with `Sec-Fetch-Site: same-origin` or a same-origin `Origin`. The tests send `same-origin`, as the SPA's `fetch` does, and `cross-site` where they check the rejection.

### DEC-API-009 — The test reset empties the tables the database lists

`apps/api/src/test/reset-database.ts`

The reset reads the table names from `pg_tables`, so a table added by a later migration is emptied without editing the reset. It reads only the current schema: Drizzle keeps its migration journal in a schema of its own, and emptying it would make the migrations run again.

### DEC-API-010 — Credentials are normalized and the password is bounded

`packages/contract/src/auth.ts`

The email is trimmed and lowercased before `z.email()` checks it, so one address can't open two accounts by case or a stray space. The password takes 8 to 256 characters: the lower bound is the flows' rule, and the upper one keeps argon2 from hashing arbitrarily large input.

### DEC-API-011 — The session doesn't expose the user's ID

`packages/contract/src/auth.ts`

`Session` is `{ user: { email } }`. The SPA has no use for the ID, and the API takes the user from the session cookie, never from the request.

### DEC-API-012 — Routes that need a session declare the `session` security scheme

`apps/api/src/app.ts`

A cookie security scheme named `session` is registered on the OpenAPI document, and every route that runs `requireSession` declares `security: [{ session: [] }]`. That is how the ownership and session tests (T-005) find the journal routes in `openapi.json`.

### DEC-API-013 — Sign-in fails the same way for an unknown email and a wrong password

`apps/api/src/auth/accounts.ts`, `apps/api/src/routes/auth.ts`

Both answer 400 with the same body, "That email and password don't match." An unknown email still runs `Bun.password.verify` against a fixed dummy hash, so both failures also take the same time. Sign-up necessarily reveals that an email has an account, because the flows require that message; sign-in must not, by body, status or timing.

### DEC-API-014 — A concurrent sign-up gets the same "already an account" answer

`apps/api/src/auth/accounts.ts`

Two sign-ups for one email can both pass the existence check. The second then hits the `users_email_unique` constraint, and that error becomes the same 400 on `email` the check would have given, instead of a 500.

### DEC-API-015 — A session token is an ID and a secret, and only the secret's hash is stored

`apps/api/src/auth/session.ts`

The ID and the secret are each 24 characters from a lowercase base32 alphabet (120 bits of randomness each), from `crypto.getRandomValues`. The row is found by ID and stores only the SHA-256 of the secret, compared with `timingSafeEqual` on the decoded bytes, so a database leak holds no usable token and the comparison leaks no timing (#33 AC4).

### DEC-API-016 — The session cookie is `Secure` in every environment

`apps/api/src/auth/cookie.ts`

The cookie is `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, with no `Domain` and a 30-day `Max-Age`. `Secure` isn't relaxed outside production, as #33 AC4 requires; the end-to-end tests run over HTTPS instead (DEC-E2E-010).

### DEC-API-017 — Extending a session slides its expiry and resends the cookie

`apps/api/src/auth/session.ts`, `apps/api/src/auth/require-session.ts`

When a session is due for extension, `expires_at` moves to 30 days from now and the response sends the cookie again with a fresh `Max-Age`, so the browser's copy expires with the row. `requireSession` does it on every route that needs a session.

### DEC-API-018 — Failed sign-ins are throttled by email, in memory

`apps/api/src/auth/sign-in-throttle.ts`, `apps/api/src/http/errors.ts`, `apps/api/src/test/reset-database.ts`

After 5 failed sign-ins for one email within a fixed 15-minute window, sign-in answers 429 with `Retry-After` until the window ends, even with the right password; a success clears the count. The key is the normalized email, not the user, so the throttle doesn't reveal whether an account exists, and attempts rejected with 429 don't extend the window. The counter lives in the API process because Railway runs a single replica; a deploy resets it. It takes its clock as a parameter so tests cross the window without waiting, and the test reset empties it.

Keying by email lets someone lock a known address out 15 minutes at a time. That's accepted for the MVP; IP keys or a shared store come with a second replica or real abuse.

### DEC-API-019 — `signInAs` inserts the user and session directly

`apps/api/src/test/sign-in-as.ts`

Tests that need a signed-in account insert the user, with an unusable password hash, and a session straight into the database, skipping argon2 so each test stays fast. They get back the user's ID and a cookie ready for `app.request()`.

### DEC-API-020 — A walk's title is trimmed and takes 1 to 120 characters

`packages/contract/src/walks.ts`

An empty title after trimming gets "Give your walk a name.", the copy in flows §4; over 120 gets "Keep the name under 120 characters." The SPA validates with the same schema, so the walker reads the same message either way.

### DEC-API-021 — A walk's date is a calendar day, never a `Date`

`packages/contract/src/walks.ts`

The date travels as `YYYY-MM-DD` and stays a Postgres `date`, never a `Date`, so no time zone can move it by a day. Only the browser knows the walker's today, so "defaults to today" is the SPA's job and the API accepts any valid day. An empty date gets "Pick the day of the walk." instead of Zod's default.

### DEC-API-022 — A walk always comes back whole

`apps/api/src/db/walks.ts`

`Walk` carries its finds (by `created_at`, then `id`), its route and its link. POST and PATCH answer with it too, so the SPA puts the response in its cache without another request.

### DEC-API-023 — The journal list is ordered by day and built in one query

`apps/api/src/db/walks.ts`

The order is `walked_on`, then `created_at`, then `id`, all descending, so two walks created in the same instant keep a stable order. `findCount`, `hasLink` and `bounds` come from the same query, with no N+1 and no pagination: a journal stays in the hundreds of walks for the MVP. A walk that crosses the antimeridian gets bounds that go the long way round, accepted for the MVP.

### DEC-API-024 — A malformed walk ID gets the same 404 without a query

`apps/api/src/db/walks.ts`, `apps/api/src/routes/walks.ts`

The param is a plain string, and the `db/` functions answer "not found" for a non-UUID without querying, since Postgres would raise on the cast. A probe can't tell a malformed ID from an unknown one or someone else's (API-004).

### DEC-API-025 — Deleting a walk is one statement and the database cascades

`apps/api/src/db/walks.ts`

The `on delete cascade` foreign keys remove its finds, route points, link and `link_finds` rows, so the route issues a single owner-scoped delete. Photo files stay in the bucket for now.

### DEC-API-026 — The ownership and session tests walk `openapi.json`

`apps/api/src/routes/journal.acceptance.test.ts`

Every operation that declares the `session` scheme is called without a cookie and must answer 401, and every one with a path parameter is called by another account and must answer the 404 an unknown ID gets. A fixture table gives each operation its parameters and body; an operation missing from it fails the test, so a new route can't skip the check (T-005, T-006).
