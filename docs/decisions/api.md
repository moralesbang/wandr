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

The session ID only finds the row; the secret is what proves the token. If sign-out deleted by ID alone, anyone holding a session's ID could end it. The secret is checked first, whether the session has expired or not, and any other token is a no-op, so signing out never fails (SPEC-accounts-sessions D4).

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
