# Spec: Sign in, sign up and the journal guard — V1

Status: implemented · Issue: [moralesbang/wandr#34](https://github.com/moralesbang/wandr/issues/34) · Scope: M1 ([`docs/02-mvp-scope.md` §6](../docs/02-mvp-scope.md#6-must-have)) · Builds on: [`SPEC-accounts-sessions.md`](SPEC-accounts-sessions.md) (implemented)

The issue is the source for the objective, the acceptance criteria AC1–AC6 and what's out of scope; this spec doesn't restate them. It records what the issue and the docs leave open, as decisions D1–D10, so the work can be built without stopping to ask.

The rules this work follows are already written and are not repeated here: screens, states and copy in [`docs/04-flows.md`](../docs/04-flows.md) §1, §3.1, §4 and §5; SPA paths in [`docs/05-architecture.md` §7](../docs/05-architecture.md#7-api-and-urls); [`knowledge/standards/web.md`](../knowledge/standards/web.md), [`data-layer.md`](../knowledge/standards/data-layer.md), [`testing.md`](../knowledge/standards/testing.md) and [`workspace.md`](../knowledge/standards/workspace.md). The API side (the four `/api/auth/*` routes, their bodies and the cookie) shipped with #33 and doesn't change, except for D9.

## Decisions

### D1 — Routes

| Path | File | Area | `staticData.title` | Tab |
| --- | --- | --- | --- | --- |
| `/sign-in` | `routes/sign-in.tsx` | Public | `Sign in` | Sign in · Wandr |
| `/sign-up` | `routes/sign-up.tsx` | Public | `Sign up` | Sign up · Wandr |
| — | `routes/_journal.tsx` | Journal layout | `Journal` | — |
| `/` | `routes/_journal/index.tsx` | Journal | `Journal` | Wandr |
| `/status` | `routes/status.tsx` | Public | `Status` | Status · Wandr |

- **`/` becomes the journal.** It renders the journal layout (D4) and an `h1` "Journal", nothing more: the list of walks, its empty state and **New walk** are E5's.
- **The health screen moves to `/status`**, unchanged: same loader, pending, error and screen components from `features/health/`. `routes/index.tsx` goes away. `GET /api/health` stays as Railway's health check.
- **The home tab stays "Wandr".** `PageTitleHost` today treats `routeId === '/'` as the home page; under the layout the journal's route ID is `/_journal/`. It MUST decide "home" by the match's path (`fullPath === '/'`), so `/` still reads "Wandr" (flows §4).
- `/spike/route-editor` stays public and outside the layout.

### D2 — The session in the data layer

New resource `sessions` in `apps/web/src/api/sessions/`, following DL-001 to DL-011:

| File | What it is |
| --- | --- |
| `queries.ts` | `sessionQueries.all() = ['sessions']`, `sessionQueries.current()` → `GET /api/auth/session`. A 401 resolves to `null` (signed out) instead of throwing: the `queryFn` calls `unwrap` and catches only `ApiError` with status 401. Any other failure throws as usual. `staleTime: Infinity`: the session changes only through this layer's own mutations. |
| `use-session.ts` | `useSession()` → `useSuspenseQuery(sessionQueries.current()).data` (`Session \| null`). |
| `use-sign-in.ts` | `{ signIn, isSigningIn, error }`. On success, `setQueryData(sessionQueries.current().queryKey, session)`. |
| `use-sign-up.ts` | `{ signUp, isSigningUp, error }`. Same cache write as sign-in. |
| `use-sign-out.ts` | `{ signOut, isSigningOut, error }`. On success, `queryClient.clear()`: nothing one account cached may outlive its session in the tab. |

- Hooks never navigate (DL-010): screens pass `onSuccess` in the action call.
- **Offline fails at once.** Queries and mutations use `networkMode: 'always'` app-wide, and queries don't retry while the browser is offline. TanStack Query's default would pause the request and leave a loading mark or a spinning button up until the network returned.
- **Other tabs follow.** Sign-in, sign-up and sign-out post on a `BroadcastChannel`. Every other tab clears its cache and runs `router.invalidate()`, so its guards run again against the new session. `invalidateQueries` alone wouldn't do it: the guards use `ensureQueryData`, which answers from the cache.
- **`ApiError` carries the body.** The forms need the API's `issues` and `message` (D6). `unwrap` passes the response's `error` (an `ErrorBody`) into `ApiError`, as `body?: ErrorBody`. The status-only behavior (404 → `notFound()`, anything else not ok → `ApiError`) doesn't change.

### D3 — The guard

- `routes/_journal.tsx`'s `beforeLoad` runs `context.queryClient.ensureQueryData(sessionQueries.current())`. With `null` it throws `redirect({ to: '/sign-in', search: { redirect: location.href } })`, where `location.href` is the path, search and hash the visitor asked for (AC3).
- `/sign-in` and `/sign-up` run the same check in their `beforeLoad`: a visitor who is already signed in goes to the validated `redirect` (D5) or `/`.
- **A failed session check** (5xx or network) shows the error screen on journal pages, so nothing private renders without a confirmed session. On `/sign-in` and `/sign-up` it counts as signed out and the form shows: the API decides once the credentials arrive, and an error page there would leave no way in.
- A 401 from a journal API call after the guard passed (a session that expired mid-visit) is not handled here: no journal API call exists yet. See Deferred.

### D4 — The journal layout and Sign out

`features/journal/journal-layout.tsx`, drawn after the Key screens canvas (artboards 4a and 4b):

- A header across the top, with a bottom `border` hairline: the wordmark "Wandr" in `t-heading` on the left; on the right a ghost `Button` with the `log-out` icon and the word **Sign out**. Below it, `<main>` holds the `<Outlet />`.
- **Sign out** calls `signOut(undefined, { onSuccess: () => navigate({ to: '/sign-in' }) })`. Signing out from a journal page doesn't set `redirect`.
- While it's sending, the button is disabled and shows a `Spinner`.
- If it fails, an `Alert` (`role="alert"`) under the header says "Couldn't sign out. Try again." and the visitor stays on the page.
- Every journal page gets Sign out because every journal route sits under this layout (AC4).
- The layout's `<main>` is a `MainLandmark` (`components/main-landmark.tsx`). The fallback screens (error, not found, loading) render through `PageFrame`. On their own they get a `<main>` as tall as the screen. Inside the layout they get only the space under the header, so a journal page that fails shows no second `<main>`.

### D5 — `redirect`

`lib/safe-redirect.utils.ts` exports `safeRedirect(value: unknown, origin: string): string | undefined`, a pure function the route calls with `location.origin`:

1. Not a string, or not starting with `/` → `undefined`.
2. Parse it with `new URL(value, origin)`. A parse error, or an origin different from `origin`, → `undefined`.
3. A parsed path that starts with `//` → `undefined`: `/.//evil.example` has this origin, but what is left of it is protocol-relative and leaves the app when followed.
4. A path that starts with `/sign-in` or `/sign-up`, compared decoded and lowercased → `undefined`, so signing in can't loop. The router reads `/Sign-In` and `/%73ign-in` as Sign in. A path that doesn't decode → `undefined`.
5. Otherwise return the parsed `pathname + search + hash`, with every `$` in the path escaped as `%24`. `navigate({ href })` reads `$` in a path as a parameter, so `/walks/$abc` would land on `/walks/undefined`.

The URL parser does the hard part: `//evil.example`, `/\evil.example` and `/` followed by a tab or newline and then `/evil.example` all resolve to another origin, and are rejected.

- `/sign-in`'s `validateSearch` keeps `redirect` only if `safeRedirect` accepts it, so a rejected value never reaches the screen.
- After sign-in the screen calls `navigate({ href: redirect ?? '/' })`.
- `/sign-up` ignores `redirect`: a new account always lands on `/` (AC1, flows §3.1 "Journal (empty)").
- The links between the screens (AC5) don't carry `redirect`.

### D6 — The forms

Both screens share one form component in `features/auth/` (one feature, so WEB-003 holds), built with TanStack Form and validated with `Credentials` from `@wandr/contract` (WEB-007). They use the Design System's components (WEB-004, the DS component table): `Card` for the panel, `Field` + `Label` + `Input` for each field, `Button` to submit, `Alert` for form-level errors, `Spinner` while sending.

| Element | Sign in | Sign up |
| --- | --- | --- |
| `h1` | "Sign in" | "Sign up" |
| Email field | label "Email", `type="email"`, `autocomplete="email"` | same |
| Password field | label "Password", `type="password"`, `autocomplete="current-password"` | `autocomplete="new-password"` |
| Submit | **Sign in** | **Sign up** |
| Link under the form (AC5) | "No account yet? **Sign up**" → `/sign-up` | "Have an account? **Sign in**" → `/sign-in` |

**Layout.** A single centered column on `background`, with the Contour mark above the card. The card fills the width minus 16 px gutters at 360 px and stops at about 400 px on wider screens. No header and no Sign out on these screens.

**Behavior.**

- `<form noValidate>`: the browser's own validation bubbles stay out of the way, and the schema's messages are the only ones.
- **Enter** in either field submits (a real `<button type="submit">`). The tab order is email, password, submit, link (flows §5, AC6).
- **Ready → sending:** the submit button is disabled, keeps its word, adds a `Spinner` and `aria-busy="true"`, and a second submit is ignored.
- **Client-side errors** come from `Credentials`. Nothing is checked while the form is filled in: the first submit checks every field and shows each error under its field. From then on each field is checked again as it's typed in, so its error clears as soon as the value is valid.
- **Server errors** map by the issue's `path`. `['email']` and `['password']` show under that field, the same way a client-side error does. `[]` shows in the form's `Alert`. So "There's already an account with this email." sits under Email, "Use at least 8 characters." under Password, and "That email and password don't match." in the Alert.
- **Every error keeps what was typed.** The email (AC1, AC2) and the password stay in their fields. Focus moves to the first field with an error, or to the Alert when the error isn't a field's. The Alert is `role="alert"`, so the message is announced either way.
- Each field's error is linked with `aria-describedby`, and the field gets `aria-invalid="true"`.

**Copy beyond flows §4** (approved by the owner for this issue):

| Case | Where | Copy |
| --- | --- | --- |
| 429 on sign-in | Alert | The API's `message`: "Too many attempts. Try again in a few minutes." |
| Network failure or 5xx on sign-in | Alert | "Couldn't sign you in. Try again." |
| Network failure or 5xx on sign-up | Alert | "Couldn't create your account. Try again." |
| Sign out fails | Alert under the journal header | "Couldn't sign out. Try again." |
| Malformed email (client and API) | Under Email | "Enter a valid email." (D9) |
| The browser is offline | A banner floating at the bottom, `role="status"` | "You're offline." |
| Sign in, sign up or sign out fails while offline | Its Alert | "You're offline. Connect and try again." |
| A page can't load while offline | The error screen | `h1` "You're offline.", then "Connect and try again." |

### D7 — Light, dark and 360 px

- Colors, sizes and radii come only from the existing tokens (WEB-005). The screens switch with `prefers-color-scheme`, as the rest of the app does today; there's no in-app theme switch.
- At 360 × 740 there's no horizontal scroll, and the heading, both fields, the submit button and the link fit without zooming. Touch targets are at least 44 × 44 px.
- Focus follows the Design System: the `focus-ring` on `:focus-visible`, and text fields turn their edge to `ring`.

### D8 — shadcn components

Added with the shadcn CLI into `components/ui/`, themed by the Design System: `input`, `label`, `field` and `spinner`. `card`, `button` and `alert` already exist. None of these brings an npm dependency beyond `radix-ui`, which is already installed. If one does, that's an Ask first.

### D9 — Contract: the email message

`Credentials.email` in `packages/contract/src/auth.ts` gets the message "Enter a valid email." for a malformed address, in place of Zod's default. The API returns it in its 400 `issues` and the form shows it from the same schema. `openapi.json` and `schema.gen.ts` are regenerated if they change (WS-005). No other change to the contract.

### D10 — WebKit and the `Secure` cookie

#33 left this open. The cookie stays `Secure` in every environment (#33's AC4), so relaxing `Secure` outside production is not an option.

- **Checked on 2026-11-29**, on macOS with Playwright's WebKit build `webkit-2388`. A `Secure; HttpOnly; SameSite=Lax` cookie set by `http://localhost` is kept and sent back, on navigation and on `fetch`. Chromium does the same.
- **Checked in CI on 2026-11-30:** WebKit on `ubuntu-24.04` drops the cookie over `http://localhost`, so the fallback below is in place.
- **If Linux WebKit drops the cookie:** serve the end-to-end tests over HTTPS.
  - `apps/api/src/index.ts` passes `tls` to `Bun.serve` when two optional variables, `TLS_CERT_FILE` and `TLS_KEY_FILE`, are set. Production never sets them; Railway terminates TLS.
  - Playwright's web server command runs `e2e/support/certificate.ts` before it starts the API. The script generates a throwaway self-signed certificate for `localhost` with `openssl` into a git-ignored folder. A `globalSetup` can't do it: Playwright starts the web server before any global setup, and the API needs the certificate to start.
  - `playwright.config.ts` switches `baseURL` and the health check to `https://localhost:3100` and sets `ignoreHTTPSErrors: true`.
  - These two variables are pre-approved for this fallback only. Any other variable is still an Ask first.

## Commands

```
Services:     bun run services
Web tests:    bun run --cwd apps/web test
E2E:          bun run --cwd apps/web build && bun run --cwd apps/web e2e
API tests:    bun run --cwd apps/api test        (D9 touches the contract)
Codegen:      bun run codegen
Typecheck:    bun run typecheck
Lint:         bun run lint
Format:       bun run format:check
All checks:   bunx turbo run lint typecheck test build
```

## Files

```
apps/web/package.json                          + @tanstack/react-form, + @axe-core/playwright (dev)
apps/web/src/api/client.ts                     ApiError carries the ErrorBody
apps/web/src/api/sessions/                     queries, use-session, use-sign-in, use-sign-up, use-sign-out
apps/web/src/routes/_journal.tsx               layout route: the guard and JournalLayout
apps/web/src/routes/_journal/index.tsx         the journal at /: h1 "Journal"
apps/web/src/routes/sign-in.tsx                validateSearch (redirect), beforeLoad, SignInScreen
apps/web/src/routes/sign-up.tsx                beforeLoad, SignUpScreen
apps/web/src/routes/status.tsx                 the health screen, moved from routes/index.tsx
apps/web/src/routes/index.tsx                  removed
apps/web/src/route-tree.gen.ts                 regenerated
apps/web/src/features/auth/                    sign-in-screen, sign-up-screen, the shared credentials form
apps/web/src/features/journal/                 journal-layout (header, Sign out), journal-screen
apps/web/src/features/app-shell/page-title-host.tsx   home is decided by path; + use-page-title.ts, page-title.constants.ts
apps/web/src/lib/safe-redirect.utils.ts        + safe-redirect.utils.test.ts
apps/web/src/components/ui/                    input, label, field, spinner (shadcn CLI)
apps/web/e2e/auth.spec.ts                      AC1–AC6 and the form states
apps/web/e2e/support/accounts.ts               signUp helper for specs that need a signed-in page
apps/web/e2e/home.spec.ts → status.spec.ts     the health check at /status
apps/web/e2e/fallbacks.spec.ts, icons.spec.ts  adjusted to a guarded /
packages/contract/src/auth.ts                  D9's message
apps/api/openapi.json, apps/web/src/api/schema.gen.ts   regenerated if D9 changes them
```

Only if D10's fallback is needed: `apps/api/src/index.ts`, `apps/api/src/env.ts`, `apps/web/playwright.config.ts`, a Playwright global setup file, `.gitignore`.

## Code style

Route files compose and features build (WEB-002). Data comes from hooks, and the caller owns navigation (DL-010):

```tsx
// src/routes/_journal.tsx
export const Route = createFileRoute('/_journal')({
  staticData: { title: 'Journal' },
  beforeLoad: async ({ context, location }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueries.current())
    if (!session) throw redirect({ to: '/sign-in', search: { redirect: location.href } })
  },
  component: JournalLayout,
})
```

```tsx
// in features/auth/sign-in-screen.tsx
const { signIn, isSigningIn } = useSignIn()
signIn(credentials, { onSuccess: () => navigate({ href: redirect ?? '/' }) })
```

Comments say why, not what, in the voice the codebase already uses.

## Testing

Each test earns its place by the defect it would catch (T-009, T-010). The acceptance criteria are proven end to end against the real API. Below that, only a pure function gets a unit test.

**`apps/web/e2e/auth.spec.ts`** (Playwright, Chromium and WebKit at phone size, against the built SPA and the real API). It has one `test` per acceptance criterion, named after it, with a fresh `walker-<uuid>@example.com` account each so no test depends on another's state or on the AC8 throttle:

| Test | What it proves |
| --- | --- |
| AC1 | Sign up lands on `/` with the "Journal" heading. An email in use and a 7-character password each show their flows §4 message on `/sign-up`, and the email field still holds what was typed. |
| AC2 | Sign in lands on `/`, and on the `redirect` page when one is given. A wrong password shows "That email and password don't match." with the email kept. |
| AC3 | Opening `/?ref=mail` signed out lands on `/sign-in?redirect=%2F%3Fref%3Dmail`; signing in returns to `/?ref=mail`. `redirect=//evil.example` and `redirect=https://evil.example` both land on `/`. |
| AC4 | The journal page offers **Sign out**. After it, the page is `/sign-in`, and opening `/` again goes to Sign in. |
| AC5 | Each screen's link opens the other. |
| AC6 | Both screens are driven with the keyboard only: Tab through the fields, Enter submits. At a 360 × 740 viewport they have no horizontal scroll, with the submit button visible. With `@axe-core/playwright` they pass in light and in dark (`colorScheme`), and so does the journal page (T-008). |
| Guard | A signed-in visitor who opens `/sign-in?redirect=…` goes to that page. A session check that fails shows "This page didn't load.", not Sign in. |
| Form states | With `page.route` holding or answering `/api/auth/*`: sending disables the button and a second Enter sends nothing more; a 429 shows the API's message; a 500 shows "Couldn't sign you in. Try again."; a failed sign-out shows "Couldn't sign out. Try again." |

- AC3 uses `/` with a search param because `/` is the only journal route so far: the guard runs only for paths that match a route under the layout, so an unknown path like `/walks/new` gets the root's Not found, not Sign in. When the New walk issue adds `/walks/new`, AC3 can move to it.
- **`apps/web/e2e/support/accounts.ts`**: `signUp(page)` posts to `/api/auth/sign-up` through `page.request`, which shares the page's cookies, and returns the email. Specs that only need to be signed in use it instead of driving the form.
- **The existing specs keep their guarantees.**
  - `home.spec.ts` becomes `status.spec.ts` and checks `/status`.
  - In `fallbacks.spec.ts`, the tests that land on `/` and expect the tab "Wandr" sign in first with the helper.
  - `icons.spec.ts` reads `<head>`, which every address serves, so a redirect from `/` doesn't change it.
- **`apps/web/src/lib/safe-redirect.utils.test.ts`** (Vitest, T-003, one case per row with `test.each`):
  - Accepted: `/`, `/walks/abc`, `/walks/abc?step=2#x`.
  - Rejected: `undefined`, `''`, `walks`, `//evil.example`, `/\evil.example`, `/\t/evil.example`, `https://evil.example`, `javascript:alert(1)`, `/sign-in`, `/sign-up?x=1`, `/.//evil.example`, `/..//evil.example`, `//[` (a parse error).
- No component tests for the forms. Every state they have is reached above, through the real screen.

## Boundaries

Inherited from `SPEC-accounts-sessions.md` and the standards. The deltas:

- **Always:** take the copy verbatim from flows §4 and D6; regenerate and commit the route tree and any generated API files; keep every journal route under `routes/_journal/`.
- **Pre-approved for this issue:** `@tanstack/react-form` and `@axe-core/playwright` (dev) in `apps/web`; the shadcn components in D8; D9's contract message; D10's two TLS variables, only if the fallback is needed.
- **Ask first:** any other dependency or environment variable; any change to the API's routes, bodies or cookie beyond D9; any copy not in flows §4 or D6.
- **Never:** relax the cookie's `Secure` attribute in any environment; navigate to a `redirect` that `safeRedirect` didn't accept; keep cached data from one account after sign-out; put a password in the URL, in storage or in a log.

## Success criteria

- AC1–AC6 pass as the Playwright tests above, on Chromium and WebKit, in CI.
- `safe-redirect.utils.test.ts` passes every row.
- `bunx turbo run lint typecheck test build` and `bun run --cwd apps/web e2e` pass, and the generated files match the code.
- **Must not change:** `/status` shows what `/` showed before; the fallback screens and the tab titles behave as before for signed-in visitors; `GET /api/health` still answers; the API test suite passes untouched apart from D9's message.

## Out of scope (deferred)

- Everything the issue lists as out of scope: the journal's list of walks, its empty state and **New walk** are E5's.
- **A 401 from a journal API call after the guard passed.** When E5 adds the first journal query, a 401 there should clear the session and send the visitor to Sign in with `redirect`. That's E5's to wire, in `unwrap` or the `QueryClient`.
- **An in-app theme switch:** the app follows the system's light or dark setting.
- **Password visibility toggle, "forgot password", email verification:** not in the MVP's scope.
- **Carrying `redirect` through Sign up:** a new account has no walks to return to.

## Open questions

None blocking. D10's CI check is a gate inside the build, with its fallback already decided.
