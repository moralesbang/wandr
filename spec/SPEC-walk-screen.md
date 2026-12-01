# Spec: New walk and the Walk screen — V1

Status: implemented · Issue: [moralesbang/wandr#37](https://github.com/moralesbang/wandr/issues/37) · Epic: [#35](https://github.com/moralesbang/wandr/issues/35) · Scope: M2 ([`docs/02-mvp-scope.md` §6](../docs/02-mvp-scope.md#6-must-have)) · Builds on: [`SPEC-walks-api`](SPEC-walks-api.md), [`SPEC-auth-screens`](SPEC-auth-screens.md) (both implemented)

The issue is the source for the objective, the acceptance criteria AC1–AC6 and what's out of scope; this spec doesn't restate them. It records what the issue and the docs leave open, as decisions D1–D11.

The rules this work follows are already written and are not repeated here: screens, tools, states, copy and keyboard path in [`docs/04-flows.md`](../docs/04-flows.md) §1, §2, §3.2, §4 and §5; paths and the map in [`docs/05-architecture.md`](../docs/05-architecture.md) §7 and §10; [`web.md`](../knowledge/standards/web.md), [`data-layer.md`](../knowledge/standards/data-layer.md), [`code-organization.md`](../knowledge/standards/code-organization.md) and [`testing.md`](../knowledge/standards/testing.md). Layout and components come from the [Design System](https://claude.ai/artifact/EdqUYYoSM61zcvvNMnocUi) and artboards 1a–1d of the [Key screens](https://claude.ai/artifact/KqRkrnF994etr17YePiQGd), except where a decision below says otherwise. The API shipped with #36 and doesn't change, except for D3's message.

## Decisions

### D1 — Routes

| Path | File | `staticData.title` | Tab |
| --- | --- | --- | --- |
| `/walks/new` | `routes/_journal/walks/new.tsx` | `New walk` | New walk · Wandr |
| `/walks/:walkId` | `routes/_journal/walks/$walkId.tsx` | `Walk` | {walk's title} · Wandr |

- The Walk route preloads `walkQueries.detail(walkId)` in its `loader` (DL-005). It declares its own `pendingComponent` and `notFoundComponent`; errors use the app's `ErrorScreen`.
- The loaded screen sets the tab to the saved title with `usePageTitle`. The hook moves out of `features/app-shell` (WEB-003).

### D2 — The data layer

`apps/web/src/api/walks/`: `queries.ts` (`all`, `list`, `detail`), `use-walk.ts`, `use-create-walk.ts`, `use-update-walk.ts`, `use-delete-walk.ts`.

- Create and update put the returned `Walk` in `detail` with `setQueryData` and invalidate `list`. Delete removes `detail` and invalidates `list`. `list` has no reader until #48; the invalidation is written now so it can't be forgotten then.
- Updates to one walk run one at a time (`useMutation`'s `scope`), so an older response never overwrites a newer one.

### D3 — New walk

A `Card` panel with `h1` "New walk", a **Title** field, a **Date** field (native `<input type="date">`) and **Save**. TanStack Form with `NewWalk` from the contract (WEB-007), behaving like the credentials form (SPEC-auth-screens D6): checks on the first submit, then as you type; errors under their field; focus to the first invalid one; **Enter** submits; the button disables with a `Spinner` while saving, and a second submit sends nothing.

- **Today** is the walker's local day, built from `getFullYear()`, `getMonth()` and `getDate()`. Never `toISOString()`, which gives the UTC day. The util is pure: `todayOf(date: Date)`, and the component passes `new Date()` (ORG-005).
- **An empty date** gets a message in the contract's `WalkDate`: "Pick the day of the walk." Without it the walker would read Zod's default.
- **Success** replaces the history entry with `/walks/:walkId` (Back doesn't return to a filled form) and opens it in **Add find** (D6).
- **Failure** shows flows §4's "Couldn't save. Your changes are still here." with **Try again**, which submits again. Both fields keep what was typed.

### D4 — Editing the title and the date

Both are edited in place and save on their own.

- The title is an `Input` labelled "Title" (the label visually hidden), styled as the page title: `type-title`, `type-display` from 768 px. A visually hidden `h1` holds the saved title. The date is a native date input labelled "Date" (label visually hidden). It shows the browser's own format, not artboard 1a's "Sat 21 Nov 2026".
- A field saves when focus leaves it or on **Enter**, if its value differs from the saved one. Typing in the date input never saves by itself: a half-typed year is already a valid date.
- The title is trimmed. An unchanged value sends nothing. `PATCH` sends only changed fields.
- An invalid value (empty title, empty date, over 120 characters) shows the contract's message under its field and isn't sent. The field keeps what was typed.
- **Escape** puts the saved value back and clears the field's error.
- A failed save shows an `Alert` with "Couldn't save. Your changes are still here." and **Try again**, which resends every valid field that still differs from the saved walk.
- A 404 on save shows the walk's Not found (D10).
- A very long title scrolls inside its one-line input. Accepted.

### D5 — Layout and header

- **Phone (from 360 px):** one screen tall. Header (**← Journal**, Sign out as an icon button named "Sign out", then title and date); the map, edge to edge, taking the space left, with the tools floating bottom center; a fixed panel under it, at most about 40% of the height, that scrolls: the finds, then **Delete walk** at its end. No `Sheet`, drag or collapse (this replaces artboard 1a's bottom sheet).
- **From 768 px:** the map fills the left; a `size-panel` (400 px) panel on the right holds the nav (Sign out with its word), title, date, finds and, at the bottom, **Delete walk** (artboard 1d). The tools sit top left over the map.
- **DOM order** follows flows §5: nav, title, date, tools, map, finds, **Delete walk**. CSS places them.
- **One header per page.** `/` keeps the "Wandr" header. `/walks/new` and every state of `/walks/:walkId` (loading, loaded, not found, error) show **← Journal** and Sign out instead, never both headers (flows §1). The journal layout owns both headers, so Sign out keeps its behavior and errors (SPEC-auth-screens D4) where it is.

### D6 — The tools

- **View**, **Add find** and **Route**, each an icon and a word (`move`, `map-pin-plus`, `route`), in a group named "Map tools"; stacked icon over word on a phone.
- **Route** shows disabled until E4. The spike keeps it enabled.
- A walk opens in **View**. New walk passes `tool: 'add-find'` in the navigation's history state, read once as the initial tool; the address stays `/walks/:walkId`. Reloading that same history entry may open in Add find again.
- **Add find** places and moves nothing until #39: a tap does nothing, and a dragged find returns to its place.
- **Escape** returns to View, except when it comes from a text or date field or an open dialog: there it only reverts the field or closes the dialog.

### D7 — The map

- `MapEditor` draws the walk's finds and route. It opens on a fixed world view; #40 and #49 own where the camera goes.
- Find markers do nothing until #39 and stay out of the Tab order (Design System, Accessibility). The focused map pans with the arrows and zooms with **+** and **−**.

### D8 — The list of finds

- A heading "{n} finds" ("1 find"; "0 finds" with an empty list) over a list, in the order the API returns.
- Each row: a small marker, the title (the first non-blank line of the note, trimmed; "Photo" when there's no note), and "Note", "Photo" or "Note and photo" (flows §4).
- Rows aren't buttons until #39 gives them something to open. The title also names the marker.

### D9 — Delete walk

- A quiet button opens an `AlertDialog` with flows §4's copy and the saved title. Focus opens on **Cancel**; **Escape** cancels; focus returns to the button. On a phone the buttons stack, the action on top.
- While deleting, the confirm button disables with a `Spinner`.
- Success goes to `/`, replacing the history entry. The walk's Not found never flashes on the way.
- A 404 counts as done. Any other failure stays in the dialog with "Couldn't delete the walk. Try again.", or offline "You're offline. Connect and try again."
- The link's sentence is #57's.

### D10 — Loading, not found, error

- **Loading:** `Skeleton`s in the shape of the header, map and panel, with `aria-busy="true"`, a visually hidden "Loading" and the skeletons `aria-hidden`.
- **Not found:** the `Empty` component with the `signpost` art, `h1` "This walk isn't here." and **Back to your journal**. Tab "Walk not found · Wandr". An unknown ID, another account's and a malformed one look the same.
- **Error:** the app's "This page didn't load." under D5's header.

### D11 — A session that expires mid-visit

This closes SPEC-auth-screens' deferred item.

- A query or mutation that fails with 401 **while the cache holds a session** drops everything cached, records the visitor as signed out and re-runs the router's guards, which send them to `/sign-in?redirect=…` for the same page. The condition keeps a wrong password on Sign in (also a 401, with no session) as it is.
- It's handled once for the whole app, in the data layer; hooks and screens don't check for 401, and the data layer doesn't navigate (DL-010): `main.tsx` re-runs the guards.
- An edit that hit the 401 is lost with the redirect. Accepted.

## Commands

```
Services:     bun run services
Web tests:    bun run --cwd apps/web test
E2E:          bun run --cwd apps/web build && bun run --cwd apps/web e2e
API tests:    bun run --cwd apps/api test        (D3 touches the contract)
Codegen:      bun run codegen
All checks:   bunx turbo run lint typecheck test build
Lint:         bun run lint
Format:       bun run format:check
```

## Project structure

```
apps/web/src/routes/_journal/walks/new.tsx, $walkId.tsx   route definitions only
apps/web/src/routes/_journal.tsx                          one header per page (D5)
apps/web/src/api/walks/                                   D2, and each find's title and contents (DL-008)
apps/web/src/api/query-client.ts, api/sessions/, main.tsx D11
apps/web/src/features/walk/                               New walk, the Walk screen and its states, finds list, delete dialog
apps/web/src/features/journal/                            header per page
apps/web/src/features/app-shell/                          loses what two features now share
apps/web/src/components/                                  the form field Sign in and walks share; ui/ alert-dialog, item, empty
apps/web/src/components/map/                              find markers out of the Tab order; route points keep focus
apps/web/src/lib/                                         usePageTitle and anything else two features share
apps/web/src/route-tree.gen.ts                            regenerated
apps/web/e2e/walk.spec.ts                                 AC1–AC6, D11
packages/contract/src/walks.ts                            D3's message
apps/api/openapi.json, apps/web/src/api/schema.gen.ts     regenerated if they change
```

## Code style

Routes compose, features build; data comes from hooks and the caller owns navigation (WEB-002, DL-010):

```tsx
// src/routes/_journal/walks/$walkId.tsx
export const Route = createFileRoute('/_journal/walks/$walkId')({
  staticData: { title: 'Walk' },
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(walkQueries.detail(params.walkId)),
  pendingComponent: WalkPending,
  notFoundComponent: WalkNotFound,
  component: WalkScreen,
})
```

```ts
// in features/walk/delete-walk-dialog.tsx
deleteWalk(walkId, { onSuccess: () => navigate({ to: '/', replace: true }) })
```

## Testing

`apps/web/e2e/walk.spec.ts` (Chromium and WebKit at phone size, built SPA, real API), one `test` per criterion, each with a fresh account (DEC-E2E-008). Walks the test only needs to exist are posted through `page.request`.

| Test | What it proves |
| --- | --- |
| AC1 | In `America/Bogota`, with a fixed clock (`page.clock.setFixedTime`) in the evening when UTC is already the next day, the date defaults to the local day. An empty title shows "Give your walk a name.", an empty date D3's message. Saving opens the walk with **Add find** pressed and **Route** disabled; Back doesn't return to the form. |
| AC2 | A new title (Enter) and date (blur) survive a reload. Escape reverts without leaving Add find; an empty title isn't saved. |
| AC3 | The dialog's copy, focus on Cancel, Cancel and Escape keep the walk and return focus. Delete lands on `/` without another `GET` of the walk after the `DELETE` (D9's no flash), and the walk's address then shows Not found. |
| AC4 | An unknown UUID, `not-a-uuid` and a second account's walk show "This walk isn't here."; **Back to your journal** goes to `/`. |
| AC5 | Nothing can create finds until #38, so the test creates a real walk and adds finds to its `GET` response with `page.route`: a multi-line note, a photo without a note and one with both show their titles and contents. |
| AC6 | Held and failed requests: the loading state, "This page didn't load.", failed create, edit and delete with their copy, and **Try again** saving. Keyboard order of D5. At 360 × 740 no horizontal scroll, with tools, panel and Delete walk reachable. Axe passes on both screens, the dialog and Not found, in light and dark (T-008). |
| Session | Cookies cleared mid-visit, then an edit: lands on `/sign-in?redirect=…` and signing in returns to the walk. A wrong password on Sign in still shows its message. |

- Unit tests (Vitest, `test.each`): `todayOf` (padding, year boundary), a find's title (first line, leading blank lines, `\r\n`, whitespace only, `null`) and its contents.
- No component tests: every state is reached through the real screen.
- `route-point-keyboard.spec.ts` keeps passing; adjust only for the group's name.

## Boundaries

Inherited from the standards and the earlier specs. The deltas:

- **Always:** take copy verbatim from flows §4 and this spec; validate with the contract's schemas; regenerate and commit the route tree and generated API files.
- **Pre-approved:** D3's contract message; shadcn `alert-dialog`, `item` and `empty`, only if they add no npm dependency beyond `radix-ui`.
- **Ask first:** any other dependency; any API change; any other new copy; a new design token.
- **Never:** build finds, photos, the route tool, camera fitting or link marks here; use `toISOString()` for a walk's day; keep one account's cached data after its session ends.

## Success criteria

- AC1–AC6 and D11 pass as the Playwright tests above, on Chromium and WebKit, in CI.
- `bunx turbo run lint typecheck test build` and the whole e2e suite pass, and generated files match the code.
- **Must not change:** `/`, Sign in, Sign up and `/status` look and behave as before; the route editor spike still edits routes; the API's tests pass.

## Out of scope (deferred)

- Adding, opening, editing, moving and deleting finds: #38, #39.
- Photos: E3. The Route tool and **Clear route**: E4.
- Where the map opens, and fitting it to a walk: #40, #49.
- The journal's list and its **New walk** button: #48. Until then `/walks/new` is reached by its address.
- **Share**, the "Shared" badge and the link's marks and sentences: E6, #57.
- The full keyboard and dark-mode pass: #59, #60.

## Open questions

None. The owner approved the spec on 2026-12-01, with this copy that flows §4 doesn't have:

| Where | Copy |
| --- | --- |
| New walk | `h1` and tab "New walk" · "Title" · "Date" · "Save" |
| New walk and Walk, empty date | "Pick the day of the walk." |
| Header | "Journal" (with the back arrow) |
| Delete walk failed | "Couldn't delete the walk. Try again." |
| Walk not found, tab | "Walk not found" |
| Finds heading, none | "0 finds" |
