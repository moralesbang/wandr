# Tasks: Sign in, sign up and the journal guard

Plan: [`plan.md`](./plan.md) · Spec: [`spec/SPEC-auth-screens.md`](../spec/SPEC-auth-screens.md) · Issue: [moralesbang/wandr#34](https://github.com/moralesbang/wandr/issues/34)

End-to-end runs need `bun run services` and `bun run --cwd apps/api db:migrate:test`, then `bun run --cwd apps/web build && bun run --cwd apps/web e2e`. Acceptance tests go in `apps/web/e2e/auth.spec.ts`, one `test` per criterion named after it, each with a fresh `walker-<uuid>@example.com` account, written to fail before the code.

## Task 1: `safeRedirect`

**Description:** The pure function that decides whether a `redirect` value may be followed (spec D5). Nothing calls it yet; Task 3 wires it into `/sign-in`'s `validateSearch`.

**Acceptance criteria:**
- [x] `safeRedirect(value: unknown): string | undefined` returns `pathname + search + hash` for a same-origin path, and `undefined` for a non-string, a value not starting with `/`, a parse error, another origin, a parsed path starting with `//`, or a path under `/sign-in` or `/sign-up`.
- [x] It parses with `new URL(value, location.origin)` and does no string matching of its own on the scheme or host.

**Verification:**
- [x] `apps/web/src/lib/safe-redirect.test.ts` with `test.each` (T-003). Accepted: `/`, `/walks/abc`, `/walks/abc?step=2#x`. Rejected: `undefined`, `''`, `walks`, `//evil.example`, `/\evil.example`, `/\t/evil.example`, `https://evil.example`, `javascript:alert(1)`, `/sign-in`, `/sign-up?x=1`, `/.//evil.example`, `/..//evil.example`, `//[`.
- [x] `bun run --cwd apps/web test`, `bun run typecheck` and `bun run lint` pass.

**Dependencies:** None

**Files likely touched:**
- `apps/web/src/lib/safe-redirect.ts`
- `apps/web/src/lib/safe-redirect.test.ts`

**Estimated scope:** XS

## Task 2: The health screen at `/status`

**Description:** `/status` renders the health screen with the same loader, pending, error and screen components from `features/health/` (spec D1). `/` keeps showing it too for now, so no spec breaks; Task 3 takes `/` over.

**Acceptance criteria:**
- [x] `routes/status.tsx` has `staticData.title` "Status" and the same `loader`, `pendingComponent`, `errorComponent` and `component` as `routes/index.tsx`.
- [x] `/status` shows the three services as answering, and its tab reads "Status · Wandr".
- [x] `GET /api/health` and the deep-link behavior are unchanged.

**Verification:**
- [x] `e2e/home.spec.ts` becomes `e2e/status.spec.ts`: the services test goes to `/status`; the deep-link test moves along unchanged.
- [x] The route tree is regenerated and committed.
- [x] `bun run typecheck`, `bun run lint` and the e2e suite pass on both projects.

**Dependencies:** None

**Files likely touched:**
- `apps/web/src/routes/status.tsx`
- `apps/web/src/route-tree.gen.ts`
- `apps/web/e2e/home.spec.ts` → `apps/web/e2e/status.spec.ts`

**Estimated scope:** S

## Task 3: The journal at `/` behind the guard

**Description:** `/` becomes the journal: the `_journal` layout route with its guard, a header with the wordmark, and an `h1` "Journal". A signed-out visitor goes to `/sign-in?redirect=<path>`. `/sign-in` exists with its final `validateSearch` and `beforeLoad`, but its screen is only the heading until Task 4 (spec D1, D2's session query, D3, D4's header). The specs that relied on the old `/` change in the same commit.

**Acceptance criteria:**
- [x] AC3, first half: opening `/?ref=mail` signed out lands on `/sign-in?redirect=%2F%3Fref%3Dmail`; `/sign-in?redirect=//evil.example` drops the value in `validateSearch`.
- [x] Signed in (through `e2e/support/accounts.ts`), `/` shows the header with "Wandr" and an `h1` "Journal", and the tab reads "Wandr": `PageTitleHost` decides "home" by `fullPath === '/'`.
- [x] `sessionQueries.current()` resolves a 401 to `null` and throws any other failure; `staleTime: Infinity`. A signed-in visitor who opens `/sign-in` goes to the validated `redirect` or `/`.

**Verification:**
- [x] `auth.spec.ts`: the AC3 test, first half.
- [x] `fallbacks.spec.ts`: `routeEditorChunks` compares with `/status`; the two "Back to the start" tests and the tab-title test sign in first with `signUp(page)` and expect "Journal" at `/`. `icons.spec.ts` passes unchanged.
- [x] The route tree is regenerated and committed; `routes/index.tsx` is gone.
- [x] `bun run --cwd apps/web test`, `bun run typecheck`, `bun run lint` and the whole e2e suite pass on both projects.

**Dependencies:** Tasks 1, 2

**Files likely touched:**
- `apps/web/src/api/sessions/queries.ts`, `apps/web/src/api/sessions/use-session.ts`
- `apps/web/src/routes/_journal.tsx`, `apps/web/src/routes/_journal/index.tsx`, `apps/web/src/routes/sign-in.tsx`
- `apps/web/src/routes/index.tsx` (removed), `apps/web/src/route-tree.gen.ts`
- `apps/web/src/features/journal/journal-layout.tsx`, `apps/web/src/features/journal/journal-screen.tsx`
- `apps/web/src/features/auth/sign-in-screen.tsx` (heading only)
- `apps/web/src/features/app-shell/page-title.tsx`
- `apps/web/e2e/support/accounts.ts`, `apps/web/e2e/auth.spec.ts`, `apps/web/e2e/fallbacks.spec.ts`

**Estimated scope:** Medium–Large (about ten hand-written files). It's the smallest step that keeps e2e green: removing the old `/` and fixing the specs that depend on it have to land together.

## Checkpoint: Foundation

- [x] `bun run --cwd apps/web test`, `bun run typecheck`, `bun run lint` and the e2e suite pass on both projects
- [x] `/status` shows what `/` showed before; `/` signed out lands on Sign in

## Task 4: Sign in through the form

**Description:** The shared credentials form and the Sign in screen: fields, submit, server issues mapped by `path`, and the navigation to `redirect` or `/` (spec D2's `useSignIn` and `ApiError` body, D5, D6 except the sending state, 429/5xx copy and focus, D8). This is the first slice that signs in through the browser, so it's the D10 gate.

**Acceptance criteria:**
- [x] AC2: a matching email and password land on `/`, or on the `redirect` page when one is given; a wrong password shows "That email and password don't match." in the form's `Alert` (`role="alert"`) and keeps the email typed.
- [x] AC3, complete: after the redirect from `/?ref=mail`, signing in returns to `/?ref=mail`; `redirect=//evil.example` and `redirect=https://evil.example` both land on `/`.
- [x] `ApiError` carries `body?: ErrorBody`, passed by `unwrap`; 404 → `notFound()` and the status-only behavior are unchanged. `useSignIn` writes the session into `sessionQueries.current()` on success and never navigates (DL-010).

**Verification:**
- [x] `auth.spec.ts`: the AC2 test and the rest of the AC3 test.
- [x] `input`, `label`, `field` and `spinner` added with the shadcn CLI; `bun install` brings no dependency beyond `radix-ui` (D8: otherwise Ask first). `@tanstack/react-form` is pinned like the other dependencies.
- [x] `bun run --cwd apps/web test`, `bun run typecheck`, `bun run lint` and e2e pass locally on both projects.
- [x] Manual check: at 360 px in light and dark, the screen matches D6's layout (Contour mark, centered card with 16 px gutters).

**Dependencies:** Task 3

**Files likely touched:**
- `apps/web/package.json`, `bun.lock`
- `apps/web/src/api/client.ts`, `apps/web/src/api/sessions/use-sign-in.ts`
- `apps/web/src/components/ui/{input,label,field,spinner}.tsx` (shadcn CLI)
- `apps/web/src/features/auth/credentials-form.tsx`, `apps/web/src/features/auth/sign-in-screen.tsx`
- `apps/web/src/routes/sign-in.tsx`
- `apps/web/e2e/auth.spec.ts`

**Estimated scope:** Medium (six hand-written files plus the shadcn components)

## Checkpoint: D10 gate

- [ ] The branch is pushed and CI's "End to end" job passes on `chromium` and `webkit`
- [x] If WebKit fails because the cookie isn't kept or sent, do Task 4F before anything else
- [x] Review with the owner before Phase 3

Result: Linux WebKit drops the `Secure` cookie over `http://localhost`. Every failing test loaded a page after getting the cookie; AC2 and AC3 passed only because the guard reads the signed-in session from the cache. Task 4F is done.

## Task 4F (conditional): End-to-end tests over HTTPS

**Description:** Only if the D10 gate fails on Linux WebKit. Serve the e2e run over HTTPS with a throwaway self-signed certificate, keeping the cookie `Secure` everywhere (spec D10's fallback).

**Acceptance criteria:**
- [x] `apps/api/src/index.ts` passes `tls` to `Bun.serve` only when `TLS_CERT_FILE` and `TLS_KEY_FILE` are both set; `env.ts` declares them optional. Production sets neither.
- [x] The web server command generates (Playwright starts it before any `globalSetup`) a certificate for `localhost` with `openssl` into a git-ignored folder; `playwright.config.ts` uses `https://localhost:3100` for `baseURL` and the health check, with `ignoreHTTPSErrors: true`.
- [ ] The whole e2e suite passes in CI on both projects.

**Verification:**
- [x] `bun run --cwd apps/api test` passes untouched.
- [ ] CI's "End to end" job is green on `chromium` and `webkit`.

**Dependencies:** Task 4

**Files likely touched:**
- `apps/api/src/index.ts`, `apps/api/src/env.ts`
- `apps/web/playwright.config.ts`, `apps/web/e2e/global-setup.ts`
- `.gitignore`

**Estimated scope:** Small–Medium

## Task 5: Sign up and the links between the screens

**Description:** The Sign up screen on the shared form, D9's email message in the contract, and the links from each screen to the other (spec D1, D2's `useSignUp`, D5's "Sign up ignores `redirect`", D6, D9).

**Acceptance criteria:**
- [x] AC1: valid data lands on `/` with the "Journal" heading. An email in use shows "There's already an account with this email." under Email, and a 7-character password shows "Use at least 8 characters." under Password; both keep the email typed.
- [x] AC5: "No account yet? **Sign up**" on Sign in opens `/sign-up`; "Have an account? **Sign in**" on Sign up opens `/sign-in`. Neither carries `redirect`.
- [x] D9: `Credentials.email` says "Enter a valid email." for a malformed address, in the API's 400 and under the form's Email field. A signed-in visitor who opens `/sign-up` goes to `/`.

**Verification:**
- [x] `auth.spec.ts`: the AC1 and AC5 tests.
- [x] `bun run codegen` regenerates `openapi.json` and `schema.gen.ts` if they change, committed with the change. `bun run --cwd apps/api test` passes; its malformed-email case may assert the new message, nothing else changes.
- [x] `bun run --cwd apps/web test`, `bun run typecheck`, `bun run lint` and e2e pass on both projects.

**Dependencies:** Task 4

**Files likely touched:**
- `packages/contract/src/auth.ts`
- `apps/api/src/routes/auth.acceptance.test.ts` (D9's message only)
- generated: `apps/api/openapi.json`, `apps/web/src/api/schema.gen.ts`, `apps/web/src/route-tree.gen.ts`
- `apps/web/src/api/sessions/use-sign-up.ts`
- `apps/web/src/routes/sign-up.tsx`, `apps/web/src/features/auth/sign-up-screen.tsx`, `apps/web/src/features/auth/sign-in-screen.tsx`
- `apps/web/e2e/auth.spec.ts`

**Estimated scope:** Medium

## Task 6: Sign out

**Description:** The **Sign out** button in the journal header, with its sending and failure states, and the cache cleared on success (spec D2's `useSignOut`, D4).

**Acceptance criteria:**
- [x] AC4: the journal page offers **Sign out** (ghost `Button`, `log-out` icon); after it the page is `/sign-in` with no `redirect`, and opening `/` again lands on Sign in.
- [x] On success `queryClient.clear()` runs, so nothing the account cached stays in the tab. While sending, the button is disabled and shows a `Spinner`.
- [x] If it fails, an `Alert` (`role="alert"`) under the header says "Couldn't sign out. Try again." and the visitor stays on `/`.

**Verification:**
- [x] `auth.spec.ts`: the AC4 test, and the failed sign-out case with `page.route` answering `/api/auth/sign-out` with a 500.
- [x] `bun run typecheck`, `bun run lint` and e2e pass on both projects.
- [x] Manual check: no loading-mark flash between Sign out and Sign in (plan risk 3).

**Dependencies:** Tasks 3, 4 (`Spinner`)

**Files likely touched:**
- `apps/web/src/api/sessions/use-sign-out.ts`
- `apps/web/src/features/journal/journal-layout.tsx`
- `apps/web/e2e/auth.spec.ts`

**Estimated scope:** Small

## Checkpoint: Core

- [ ] AC1–AC5 pass on both projects, locally and in CI
- [ ] `bun run codegen` and `bun run --cwd apps/web build` leave no diff in generated files

## Task 7: Form states, focus and AC6

**Description:** The rest of D6 and D7 on the shared form: the sending state, the 429 and 5xx copy, focus on the first error, and the AC6 checks (keyboard, 360 px, axe in light and dark) on both screens and the journal page (T-008).

**Acceptance criteria:**
- [x] Sending disables the submit button, keeps its word, adds a `Spinner` and `aria-busy="true"`, and a second Enter sends nothing more. A 429 shows the API's `message`; a network failure or 5xx shows "Couldn't sign you in. Try again." or "Couldn't create your account. Try again.".
- [x] After any error, focus moves to the first field with one, or to the `Alert`; each field error is linked by `aria-describedby` and the field has `aria-invalid="true"`.
- [x] AC6: both screens work keyboard-only (Tab order email, password, submit, link; Enter submits); at 360 × 740 there's no horizontal scroll and the submit button is visible; touch targets are at least 44 × 44 px; both screens and the journal page pass `@axe-core/playwright` in light and dark.

**Verification:**
- [x] `auth.spec.ts`: the AC6 test and the "Form states" tests (`page.route` holding or answering `/api/auth/*`).
- [x] `@axe-core/playwright` added as a dev dependency, pinned.
- [x] `bunx turbo run lint typecheck test build`, `bunx oxfmt --check` and e2e pass on both projects.

**Dependencies:** Tasks 5, 6

**Files likely touched:**
- `apps/web/package.json`, `bun.lock`
- `apps/web/src/features/auth/credentials-form.tsx`
- `apps/web/e2e/auth.spec.ts`

**Estimated scope:** Medium

## Checkpoint: Complete

- [ ] `bunx turbo run lint typecheck test build`, `bunx oxfmt --check` and `bun run --cwd apps/web e2e` pass; `bunx turbo run codegen` leaves no diff
- [ ] AC1–AC6 pass on Chromium and WebKit in CI; `safe-redirect.test.ts` passes every row
- [ ] Must not change: `/status` shows what `/` used to; the fallback screens and tab titles behave as before for signed-in visitors; `GET /api/health` answers; the API suite passes apart from D9's message
- [ ] Spec status set to implemented; `tasks/` removed before merge
