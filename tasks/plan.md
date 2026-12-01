# Implementation Plan: New walk and the Walk screen

Source spec: [`spec/SPEC-walk-screen.md`](../spec/SPEC-walk-screen.md) · Issue: [moralesbang/wandr#37](https://github.com/moralesbang/wandr/issues/37) · Epic: [#35](https://github.com/moralesbang/wandr/issues/35)

## Overview

`/walks/new` and the frame of `/walks/:walkId` in the SPA: the first journal data hooks, the header for walk pages, the map with its tools, the list of finds, editing the title and date in place, deleting the walk, every state of both screens, and sending an expired session to Sign in. Outside the SPA, one message in the contract.

## Architecture decisions

The spec's D1–D11 hold. This plan adds how they're built:

- **The journal layout owns every journal header.** `features/journal/journal-layout.tsx` shows "Wandr" on `/` and **← Journal** everywhere else, with the same Sign out. Every state of a walk page (loading, loaded, not found, error) renders inside its outlet, so none of them can lose the header, and Sign out doesn't move out of its feature.
- **On desktop the header moves over the panel with CSS.** From 768 px, while the Walk route is loading or loaded, the layout places its header at the top of the right-hand column and the screen leaves room for it. Not found and error keep it across the top.
- **Find titles are shaped in the data layer** (DL-008): `useWalk` adds each find's title and contents with `select`, from pure functions in `api/walks/`.
- **A 404 is never retried.** `unwrap` throws it as `notFound()`, which isn't an `ApiError`, so today's retry rule would ask three times before showing Not found. The first journal query exposes it; Task 1 fixes it.
- **Each save sends every valid field that differs from the saved walk.** A later save then can't hide an earlier failure, and **Try again** is the same call.
- **A field two features use moves to `components/`** (ORG-007): the credentials field becomes the shared form field of Sign in, Sign up, New walk and the Walk header. `usePageTitle` moves to `lib/`.
- **Acceptance tests before code, per slice**: `test(#37)` then `feat(web)`, as #36 did.
- **Every `Why:` comment** points at a spec decision or a new `DEC-WEB-*` entry written in the same task.

## Task list

Details, acceptance criteria and verification for each task are in [`todo.md`](./todo.md).

### Phase 1: The screen
- [x] Task 1: The Walk route, its data, header, loading and Not found (AC4)
- [x] Task 2: New walk (AC1)
- [x] Task 3: The map, the tools, the list of finds and the layout (AC5)

### Checkpoint: Core
- [x] All checks and the whole e2e suite pass; the owner looks at the screen on a phone and a laptop

### Phase 2: Changes
- [x] Task 4: Edit the title and the date (AC2)
- [x] Task 5: Delete walk (AC3)
- [x] Task 6: A session that expires mid-visit (D11)

### Phase 3: The whole screen
- [x] Task 7: Loading, error, save-failed, 360 px, keyboard and axe (AC6)

### Checkpoint: Complete
- [x] All checks and the whole e2e suite pass; codegen leaves no diff
- [x] AC1–AC6 and D11 pass on Chromium and WebKit; the spec's success criteria hold

## Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Delete removes the cached walk in the hook before the caller navigates, so the mounted `useSuspenseQuery` may refetch, get a 404 and flash Not found | High | Task 5 writes the "no `GET` after `DELETE`" assertion first and picks the mechanism against it, with cache work in the hook (DL-009) and navigation in the caller (DL-010). Recorded as a DEC. |
| Re-running the guards while a loader is failing with 401 leaves the error screen up | High | Task 6 tests both paths, a page load and a save, and asserts the final address. A brief flash is acceptable. |
| The desktop header over the panel overlaps the title or breaks the other states | Medium | One place decides it, from the route and its status; Task 3 checks every state at desktop size. |
| The tools cover the map's attribution at 360 px | Medium | Checked in Task 3; the tools move up if they overlap. |
| Closing a dialog or reverting a field with Escape also switches to View | Medium | The listener skips events already handled or from fields and dialogs (D6); Tasks 4 and 5 assert the tool stays. |
| `fill` on a date input behaves differently in WebKit at phone size | Medium | Confirmed on Task 2's first run. |
| `page.clock` stalls MapLibre | Low | `setFixedTime` only, never `install`. |

## Parallelization

None. Every task touches `features/walk/` or the shared routes, and each builds on the one before, so the work runs in one session.

## Open questions

None beyond the spec's.
