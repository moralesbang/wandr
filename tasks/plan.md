# Implementation Plan: Sign in, sign up and the journal guard

Source spec: [`spec/SPEC-auth-screens.md`](../spec/SPEC-auth-screens.md) · Issue: [moralesbang/wandr#34](https://github.com/moralesbang/wandr/issues/34)

## Overview

The SPA side of accounts: `/sign-in` and `/sign-up` screens, the `_journal` layout whose guard sends a signed-out visitor to `/sign-in?redirect=…`, Sign out on every journal page, and the health screen moved to `/status`. The API from #33 stays as it is, apart from D9's email message. AC1–AC6 are proven end to end in `apps/web/e2e/auth.spec.ts` on Chromium and WebKit; the only unit test is `safeRedirect`'s table.

## Architecture decisions

The spec's D1–D10 hold. This plan adds only how the work is ordered and tested:

- **The browser sign-in comes early because it carries the plan's biggest risk.** D10 isn't verified on CI's Linux WebKit. Task 4 is the first slice that signs in through the form, and the checkpoint after it pushes the branch and waits for CI's e2e job on both Playwright projects before Tasks 5–7 build on it. If WebKit drops the cookie, Task 4F (the HTTPS fallback D10 already decided) runs before anything else.
- **`/` changes in one task, together with the specs that depend on it.** Removing `routes/index.tsx` breaks `fallbacks.spec.ts` (it expects the health screen's `h1` "Wandr" at `/`) and `home.spec.ts`. Task 2 adds `/status` next to the old `/` so nothing breaks. Task 3 then swaps `/` for the guarded journal and fixes those specs in the same commit, so every commit leaves e2e green.
- **The guard ships with a `/sign-in` route whose screen is only its heading.** `redirect({ to: '/sign-in' })` needs the route to exist. Task 3 adds the route with its final `validateSearch` and `beforeLoad`, and Task 4 replaces the screen with the form. The stub never reaches `main`.
- **`auth.spec.ts` grows one acceptance criterion per task**, named after it, each with a fresh `walker-<uuid>@example.com` account. Tasks write their criterion's test first and watch it fail. AC3 starts in Task 3 (the redirect to Sign in) and is finished in Task 4 (the return after signing in).
- **One shared form, built once.** Task 4 builds `features/auth/credentials-form.tsx` for Sign in, with server issues mapped by `path`. Task 5 reuses it for Sign up and adds only what differs (the copy, `autocomplete`, the link, D9's message). Task 7 adds the sending state, the 429 and 5xx copy, focus management and the AC6 checks to that same component.
- **`fallbacks.spec.ts` compares the route editor's chunks with `/status`'s chunks, not `/`'s.** It only needs some page other than the editor, and `/status` needs no sign-in. The tests that land on `/` and expect the tab "Wandr" sign in first with `e2e/support/accounts.ts`.

## Task list

Details, acceptance criteria and verification for each task are in [`todo.md`](./todo.md).

### Phase 1: Foundation
- [x] Task 1: `safeRedirect` (D5)
- [x] Task 2: The health screen at `/status` (D1)
- [x] Task 3: The journal at `/` behind the guard (D1–D3, AC3 first half)

### Checkpoint: Foundation
- [x] Web tests, typecheck, lint and e2e pass; `/status` shows what `/` used to; `/` signed out lands on `/sign-in?redirect=%2F`

### Phase 2: Sign in (the D10 gate)
- [x] Task 4: Sign in through the form (AC2, AC3)
- [x] Task 4F: end-to-end tests over HTTPS (D10 fallback): CI's Linux WebKit drops the cookie: end-to-end tests over HTTPS (D10 fallback)

### Checkpoint: D10 gate
- [ ] The branch is pushed and CI's e2e job passes on `chromium` and `webkit`; review with the owner before Phase 3

### Phase 3: Sign up and Sign out
- [x] Task 5: Sign up and the links between the screens (AC1, AC5, D9)
- [x] Task 6: Sign out (AC4)

### Checkpoint: Core
- [ ] AC1–AC5 pass on both projects; `bun run codegen` leaves no diff

### Phase 4: States and accessibility
- [x] Task 7: Form states, focus and AC6

### Checkpoint: Complete
- [ ] `bunx turbo run lint typecheck test build`, `bunx oxfmt --check` and `bun run --cwd apps/web e2e` pass; generated files match the code
- [ ] AC1–AC6 pass on Chromium and WebKit in CI; the spec's success criteria and "must not change" list hold
- [ ] Spec marked implemented; `tasks/` dropped before merge, as with #33

## Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Linux WebKit in CI drops the `Secure` cookie set over `http://localhost` (D10) | High | Task 4 is the first browser sign-in, and the checkpoint after it waits for CI on both projects. Task 4F's fallback is already decided and its two variables pre-approved. |
| Swapping `/` breaks `fallbacks.spec.ts` in ways not listed in the spec | Medium | Task 3 runs the whole e2e suite, not just `auth.spec.ts`. Known breaks: `routeEditorChunks`' baseline, the two "Back to the start" tests, the tab-title test. `icons.spec.ts` and "before the app runs" read `<head>` or abort JS, so a redirect doesn't change them. |
| `queryClient.clear()` on sign-out re-suspends the mounted journal before `navigate` runs, and the layout flashes the loading mark | Low | Task 6's AC4 test asserts the page ends on `/sign-in`. If a flash shows in the manual check, navigate first and clear in the same `onSuccess` once the journal has unmounted. Nothing from the old account may survive either way. |
| Mapping server `issues` into TanStack Form field errors fights the library's error model | Medium | Task 4 does it for the first failure (wrong password → Alert) and Task 5 for the field errors (email in use, short password). If `setErrorMap` doesn't fit, use `onSubmitAsync` returning `{ form, fields }`. Either way the visible behavior is what the AC tests assert. |
| `Credentials` trims and lowercases `email`, but TanStack Form validates without applying the transform | Low | The form sends what was typed; the API normalizes it (#33 D2). AC1/AC2 assert the field keeps exactly what was typed. |
| A test signs in many times with one email and hits AC8's throttle | Low | Every test creates its own `walker-<uuid>@example.com` account. |

## Parallelization

Tasks 1 and 2 touch no common files and can run at the same time. From Task 3 on, every task edits `auth.spec.ts`, the route tree or `credentials-form.tsx`, so Tasks 3–7 stay sequential. Task 6 doesn't need Task 5, but both edit `auth.spec.ts`. The work fits in one session.

## Open questions

Raised by the review of Task 3. None blocks Task 4; decide each where it says.

1. **Fallback screens inside the journal layout** (before closing the spec). A journal page that throws shows `ErrorScreen` inside the layout's `<main>`: two nested main landmarks and a full-height block under the header. Not found and the loading mark would land in the same place (inferred). The success criteria say fallbacks behave as before. Either the screens drop their own `<main>` and `min-h-screen` under a layout, or `<main>` moves into the screens, which departs from D4.
2. **Offline requests pause** (Task 4). TanStack Query's default `networkMode` holds a mutation while the browser is offline: no "Couldn't sign you in. Try again.", and the credentials are sent when the network returns. Consider `networkMode: 'always'` for the auth mutations and the session query.
3. **`safeRedirect` and the router** (Task 4). It accepts `/Sign-In` and `/%73ign-in`, which the router reads as Sign in (no loop found), and paths with `$`, which `navigate({ href })` treats as a template (`/walks/$abc` lands on `/walks/undefined`). Both stay on this origin. Tightening either changes D5.
4. **Other tabs** (owner). `staleTime: Infinity` means a tab doesn't notice a sign-in or sign-out made in another one until it reloads or the cached answer is collected. Changing it changes D2 and D3. For E5: `invalidateQueries` won't make the guard ask again, because it uses `ensureQueryData`.
5. **A failed session check** (owner). The spec doesn't say what shows. Today it is the error screen on `/` and on `/sign-in`, so Sign in is out of reach while that endpoint fails.
6. **The D10 gate comes earlier** (next session). `fallbacks.spec.ts` and `auth.spec.ts` already need WebKit to keep the cookie, so the first CI run after Task 3 answers D10. Pushing and opening the draft PR before Task 4 would settle it first.
