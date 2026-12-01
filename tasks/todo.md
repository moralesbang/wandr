# Tasks: New walk and the Walk screen

Plan: [`plan.md`](./plan.md) · Spec: [`spec/SPEC-walk-screen.md`](../spec/SPEC-walk-screen.md) · Issue: [moralesbang/wandr#37](https://github.com/moralesbang/wandr/issues/37)

Every task needs `bun run services` running. Acceptance tests are written to fail before the code. Paths without a prefix are under `apps/web/`. Tasks go over five files because code splits one kind per file.

**Every task also passes** `bunx turbo run lint typecheck test build`, `bun run format:check` and, for the e2e specs it names:

```
bun run --cwd apps/web build && bun run --cwd apps/web e2e walk.spec.ts
```

## Task 1: The Walk route, its data, header, loading and Not found

**Description:** `/walks/:walkId` loads a real walk and shows its title (D1, D2). The journal layout gets the second header (D5), and the route its loading and Not found states (D10).

**Acceptance criteria:**
- [ ] AC4: an unknown UUID, `not-a-uuid` and another account's walk show "This walk isn't here." with **Back to your journal**, tab "Walk not found · Wandr", after a single `GET`.
- [ ] A walk of yours shows its title as the `h1`, tab "{title} · Wandr", under **← Journal** and Sign out; while it loads, skeletons with a hidden "Loading".
- [ ] `/` keeps the "Wandr" header, and no page shows both.

**Verification:**
- [ ] `walk.spec.ts` AC4 passes; a helper in `e2e/support/walks.ts` creates walks through the API.
- [ ] `auth.spec.ts` and `fallbacks.spec.ts` still pass.

**Dependencies:** None

**Files likely touched:**
- `src/api/walks/queries.ts`, `use-walk.ts`; `src/api/query-client.ts`
- `src/routes/_journal/walks/$walkId.tsx`, `src/route-tree.gen.ts`
- `src/features/journal/journal-layout.tsx`
- `src/features/walk/walk-screen.tsx`, `walk-pending.tsx`, `walk-not-found.tsx`
- `src/lib/hooks/use-page-title.ts`, `src/lib/page-title.constants.ts`, `src/features/app-shell/`
- `src/components/ui/empty.tsx` (shadcn)
- `e2e/walk.spec.ts`, `e2e/support/walks.ts`

**Estimated scope:** Large

## Task 2: New walk

**Description:** `/walks/new` with its form (D3), the contract's message for an empty date, the create hook, and opening the new walk with the Add find tool asked for in history state (D6).

**Acceptance criteria:**
- [ ] AC1: in `America/Bogota`, in the evening when UTC is already the next day, the date defaults to the local day.
- [ ] AC1: an empty title shows "Give your walk a name.", an empty date "Pick the day of the walk.", and nothing is sent; a second submit while saving sends nothing.
- [ ] Saving opens `/walks/:walkId`, passing `tool: 'add-find'`; Back doesn't return to the form. A failed save keeps both fields and offers **Try again**.

**Verification:**
- [ ] `walk.spec.ts` AC1 passes on both projects (the tool's pressed state is asserted in Task 3).
- [ ] An API test row for `date: ''` asserts the message; `bun run codegen` is run and any diff committed; the API suite passes.
- [ ] `todayOf` has `test.each` rows for padding and the year boundary.
- [ ] `auth.spec.ts` passes after the field moves.

**Dependencies:** Task 1

**Files likely touched:**
- `packages/contract/src/walks.ts`, `apps/api/src/routes/walks.acceptance.test.ts`
- `src/api/walks/use-create-walk.ts`
- `src/routes/_journal/walks/new.tsx`, `src/main.tsx` (history state's type)
- `src/features/walk/new-walk-screen.tsx`, `today.utils.ts` and its test, the save-failed alert
- `src/components/form-field.tsx` (from `features/auth/credential-field.tsx`)
- `e2e/walk.spec.ts`

**Estimated scope:** Large

## Task 3: The map, the tools, the list of finds and the layout

**Description:** The Walk screen's frame: the map with the walk's finds and route (D7), the tools (D6), the list (D8) and both layouts, desktop header included (D5).

**Acceptance criteria:**
- [ ] AC5: with finds added to the `GET` response (`route.fetch()` in `page.route`), the list shows "3 finds" and each row's title and "Note", "Photo" or "Note and photo", beside the map; an empty walk shows "0 finds".
- [ ] A walk opens in View and a new walk in Add find; Route is disabled here and enabled in the spike; the group is "Map tools"; Escape returns to View unless it comes from a field or a dialog. Tapping the map places nothing.
- [ ] Phone and desktop match D5, with its DOM order; find markers are out of the Tab order, route points keep theirs; the attribution stays visible at 360 px.

**Verification:**
- [ ] `walk.spec.ts` AC5 passes, and AC1 now asserts **Add find** pressed and **Route** disabled.
- [ ] `test.each` rows for a find's title (first line, leading blank lines, `\r\n`, whitespace only, `null`) and contents.
- [ ] `route-point-keyboard.spec.ts` passes with the new group name.
- [ ] Manual check in the browser at 360 × 740 and 1440 × 900: loaded, loading and Not found, light and dark.

**Dependencies:** Task 2

**Files likely touched:**
- `src/api/walks/use-walk.ts`, `find-summary.utils.ts` and its test
- `src/features/walk/walk-screen.tsx`, the finds list, `walk-pending.tsx`
- `src/features/walk/editor-tools.tsx`, `.types.ts`, `.constants.ts`, `.utils.ts`
- `src/components/map/find-marker.tsx`, `map-handle.tsx`, `.types.ts`
- `src/components/ui/item.tsx` (shadcn)
- `src/features/journal/journal-layout.tsx`
- `e2e/walk.spec.ts`, `e2e/route-point-keyboard.spec.ts`

**Estimated scope:** Large

## Checkpoint: Core

- [ ] All checks and `bun run --cwd apps/web e2e` pass
- [ ] The owner looks at both screens on a phone and a laptop

## Task 4: Edit the title and the date

**Description:** The two fields of D4, with TanStack Form and the contract's schemas, and an update hook whose saves run one at a time.

**Acceptance criteria:**
- [ ] AC2: a title saved with Enter and a date saved on blur are still there after a reload; typing in the date input alone sends nothing.
- [ ] Escape restores the saved value and keeps the current tool; an empty title or date shows its message and isn't sent.
- [ ] A failed save shows "Couldn't save. Your changes are still here."; **Try again** sends every valid unsaved field. A 404 shows Not found.

**Verification:**
- [ ] `walk.spec.ts` AC2 passes.
- [ ] `test.each` rows for which changes a save sends.

**Dependencies:** Task 3

**Files likely touched:**
- `src/api/walks/use-update-walk.ts`
- `src/features/walk/walk-details.tsx`, `.types.ts`, `.utils.ts` and its test
- `src/features/walk/walk-screen.tsx`
- `e2e/walk.spec.ts`

**Estimated scope:** Medium

## Task 5: Delete walk

**Description:** The button, the confirmation and the delete hook (D9). A 404 resolves as done.

**Acceptance criteria:**
- [ ] AC3: the dialog has flows §4's copy with the saved title, opens on **Cancel**; Cancel and Escape keep the walk, return focus and keep the tool.
- [ ] AC3: **Delete walk** lands on `/` with no `GET` of the walk after the `DELETE`; its address then shows Not found, and Back doesn't show the walk.
- [ ] A failure stays in the dialog with "Couldn't delete the walk. Try again.", or the offline copy.

**Verification:**
- [ ] `walk.spec.ts` AC3 passes, its assertion written first.
- [ ] The mechanism that avoids the flash has its `DEC-WEB-*` entry.

**Dependencies:** Task 4

**Files likely touched:**
- `src/api/walks/use-delete-walk.ts`
- `src/features/walk/delete-walk-dialog.tsx`, `.types.ts`
- `src/features/walk/walk-screen.tsx`
- `src/components/ui/alert-dialog.tsx` (shadcn)
- `docs/decisions/web.md`
- `e2e/walk.spec.ts`

**Estimated scope:** Medium

## Task 6: A session that expires mid-visit

**Description:** D11: query and mutation caches report a 401 while a session is cached; the data layer drops everything, records signed out and calls a listener that `main.tsx` registers to re-run the guards.

**Acceptance criteria:**
- [ ] With cookies cleared, a save and a load of another walk each land on `/sign-in?redirect=…`; signing in returns to that page.
- [ ] A wrong password on Sign in still shows its message and keeps the form.
- [ ] No hook or screen checks for 401, and nothing in `src/api/` navigates.

**Verification:**
- [ ] `walk.spec.ts` Session test and `auth.spec.ts` pass.

**Dependencies:** Task 4

**Files likely touched:**
- `src/api/query-client.ts`, `src/api/sessions/session-expiry.effects.ts`
- `src/main.tsx`
- `docs/decisions/web.md`
- `e2e/walk.spec.ts`

**Estimated scope:** Small

## Task 7: The whole screen

**Description:** AC6 across both screens, closing whatever the earlier tasks left.

**Acceptance criteria:**
- [ ] AC6: held and failed requests show the loading state, "This page didn't load." under the header, and each save-failed copy.
- [ ] AC6: at 360 × 740 neither screen scrolls sideways, and tools, panel and **Delete walk** are reachable; the keyboard follows D5's order.
- [ ] AC6: axe passes on New walk, Walk, the dialog and Not found, in light and dark.

**Verification:**
- [ ] `walk.spec.ts` AC6 passes on both projects (WebKit uses `Alt+Tab` for links, DEC-E2E-002; error waits are 20 s, DEC-E2E-001).
- [ ] The whole e2e suite passes.

**Dependencies:** Tasks 5 and 6

**Files likely touched:**
- `e2e/walk.spec.ts`, `docs/decisions/e2e.md`
- fixes in `src/features/walk/`

**Estimated scope:** Medium

## Checkpoint: Complete

- [ ] `bunx turbo run lint typecheck test build` and `bun run --cwd apps/web e2e` pass; `bun run codegen` leaves no diff
- [ ] AC1–AC6 and D11 pass; the spec's success criteria hold
- [ ] `/`, Sign in, Sign up, `/status` and the spike behave as before
- [ ] Ready for review
