# Decisions — Web

Entries `DEC-WEB-*`, in the format of the [README](README.md#entries).

### DEC-WEB-001 — The PNG icons are generated from the SVGs

`apps/web/scripts/build-icons.sh`

Every PNG icon is rendered from `favicon.svg` or `icons/mark-bleed.svg`, so no size can drift from the mark. A change goes into the SVG and the script runs again; a PNG edited by hand is lost the next time it runs. The script needs ImageMagick (`magick`).

### DEC-WEB-002 — Queries retry only what asking again can change

`apps/web/src/api/query-client.ts`

A 4xx answers the same request the same way every time, and `unwrap` throws a 404 as the Router's `notFound()` instead of an `ApiError`, so the rule checks for both. Retrying it only delays the screen that says so. A 5xx or a dropped connection can pass, so a query asks up to twice more before it fails. Offline, a retry can't succeed and only keeps the visitor waiting (DEC-WEB-030).

### DEC-WEB-003 — The session channel posts without a target origin

`apps/web/src/api/sessions/session-channel.effects.ts`

`unicorn/require-post-message-target-origin` is written for `window.postMessage`, where a message without a target origin can reach any origin. `BroadcastChannel.postMessage` takes no target origin and reaches only this origin, so the rule doesn't apply there and is disabled on that line.

### DEC-WEB-004 — MapLibre's worker starts from a Blob

`apps/web/src/components/map/base-map.effects.ts`

MapLibre looks for its worker file next to its own script, and Vite's build moves both. Vite's dev server also rewrites every module it serves, and a rewritten worker fails to start. The worker is one self-contained file, so it is imported as text into the map's chunk and started from a Blob URL, the same way in development and in production.

### DEC-WEB-005 — A marker keeps its own presses from the map

`apps/web/src/components/map/map-handle.tsx`, `apps/web/src/components/map/use-marker-press.ts`

MapLibre pans on the `mousedown` and `touchstart` that bubble up to its canvas container, where the markers live. A marker whose drag edits stops them there, so the map never starts to pan; one whose drag doesn't edit lets them through. The listeners are native, because React's own run at the root, after MapLibre has seen the event. A marker whose drag edits also sets `touch-none`, or the browser scrolls the page instead.

A click on a marker stops there too, so a tap on a marker is never a tap on the empty map. A click from the keyboard counts as a tap.

### DEC-WEB-006 — The stretch's ends step one point at a time

`apps/web/src/components/map/stretch-controls.tsx`

On a phone a finger covers several route points, so choosing an end by tapping is imprecise; stepping one point at a time is exact. The steps are buttons, which is also how the keyboard chooses a stretch.

### DEC-WEB-007 — Markers and the map share one tap tolerance

`apps/web/src/components/map/tap.constants.ts`

MapLibre counts a press that travels less than its `clickTolerance` as a click on the map. The markers judge their own taps, so they use the same distance, and a press means the same on a marker as on the empty map.

### DEC-WEB-008 — The map's tokens are read once per colour scheme

`apps/web/src/components/map/map-tokens.effects.ts`

`useSyncExternalStore` compares snapshots by identity and renders again whenever it gets a new object, so a fresh object on every read would render without end. One reading is kept per colour scheme, and the snapshot stays the same object until the scheme changes.

### DEC-WEB-009 — Delete and Backspace keep their meaning when they delete nothing

`apps/web/src/components/map/map.types.ts`

A marker's delete handler returns whether it deleted, and only then is the key's default prevented. Where the current tool deletes nothing, the key keeps its usual meaning.

### DEC-WEB-010 — The error screen never shows the error

`apps/web/src/features/app-shell/error-screen.tsx`

What failed, a message or a stack, is no use to a reader. The screen says the page didn't load and offers Try again; offline it says that's why (DEC-WEB-041), and Try again works once the connection is back.

### DEC-WEB-011 — The offline banner's live region is always rendered

`apps/web/src/features/app-shell/offline-banner.tsx`

A screen reader announces a change inside a live region that is already in the page. The `status` element is always rendered and only its message comes and goes, so the message is announced when it appears.

### DEC-WEB-012 — A message never moves what's below it

`apps/web/src/features/app-shell/offline-banner.tsx`, `apps/web/src/components/form-field.tsx`

A message that pushes the page down moves what's under the pointer, and a press that starts on a button and ends off it loses the click. The offline banner floats at the bottom of the screen, and a field keeps the line for its error even when it's empty, so an error appearing or clearing never moves the fields and the button below it.

### DEC-WEB-013 — The credentials form submits while invalid

`apps/web/src/features/auth/credentials-form.tsx`

By default TanStack Form ignores a submit while the form is invalid, so only the first failed submit would move focus to the first field with an error. With `canSubmitWhenInvalid` every submit runs the checks again, and each failed one moves focus (DEC-WEB-039).

### DEC-WEB-014 — What the tool edits sits on top

`apps/web/src/features/walk/map-editor.utils.ts`

Finds, route points and handles have 44 × 44 px hit areas that overlap where they are close, and the higher one takes the press. The Route tool puts route points above finds, and the other tools put finds above route points, so a press reaches what the current tool edits. Handles stay lowest.

### DEC-WEB-015 — The handles stay put while one is dragged

`apps/web/src/features/walk/map-editor.tsx`

The handles sit at the midpoints of the route. While a handle is dragged, the route on screen already holds the point it inserts, and midpoints taken from it would move the handles around it, the dragged one included. They are taken from the route as it was until the drag ends.

### DEC-WEB-016 — The spike's IDs come from a counter

`apps/web/src/features/walk/spike/route-editor-spike.effects.ts`

`crypto.randomUUID()` exists only in secure contexts, and a phone reaches the dev server over plain http on the local network. The IDs only need to be unique on the spike's page, so a counter is enough.

### DEC-WEB-017 — Offline is judged when the failure arrives

`apps/web/src/lib/hooks/use-failed-offline.ts`

A form's message says why its last attempt failed. Judging it once, when the failure arrives, keeps the message the same when the connection comes back; judging it on every render would change it under the visitor.

### DEC-WEB-018 — A road's width matches its class at each zoom stop

`apps/web/src/lib/map-style.utils.ts`

MapLibre takes `zoom` only as the input of a top-level `interpolate` or `step`, so the road's class can't choose between two zoom curves. The style has one zoom curve, and each of its stops matches the class itself.

### DEC-WEB-019 — The route title test checks its fixtures with the real app

`apps/web/src/lib/route-titles.acceptance.test.ts`

`StaticDataRouteOption` declares `title` as required in the app's own code, so a router file type-checked on its own would pass without titles. Each fixture is checked together with `src/`, as `bun run typecheck` checks the app. A titled fixture is checked the same way and must have no errors, so the errors on the untitled one come from the missing title and not from the fixture.

### DEC-WEB-020 — TanStack Query decides what is fresh

`apps/web/src/main.tsx`

The router keeps a preloaded route's loader result for 30 seconds by default and skips the loader meanwhile. Loaders here only fill TanStack Query's cache, where each query's `staleTime` decides what is fetched again. With `defaultPreloadStaleTime` at 0 the router always runs the loader and leaves the decision to the query.

### DEC-WEB-021 — The fallback screens are the router's defaults

`apps/web/src/main.tsx`

The not found, error and pending screens are set once on the router, so every route gets them, a route added later included, without declaring them itself.

### DEC-WEB-022 — `validateSearch` on Sign in always returns `redirect`

`apps/web/src/routes/sign-in.tsx`

The router lays `validateSearch`'s result over the address's own search params. A result without the `redirect` key would leave the address's raw value in place, so a value `safeRedirect` rejected would still reach the screen. The key is returned as `undefined` instead.

### DEC-WEB-023 — The focus ring keeps a transparent outline

`apps/web/src/index.css`

The focus ring is a `box-shadow`, which forced colours mode removes. A transparent outline is drawn in the system's colour there, so a focused element still shows a ring.

### DEC-WEB-024 — In development Vite serves the SPA

`apps/api/src/env.ts`, `apps/web/vite.config.ts`

In development Vite serves the SPA with its dev server and passes `/api` to the API on port 3000, so the SPA still calls its own origin, as it does in production, where Hono serves both (architecture §2). The API has no built files to serve then, and `WEB_DIST` stays unset.

### DEC-WEB-025 — A deleted walk leaves the cache without a refetch

`apps/web/src/api/walks/use-delete-walk.ts`

The walk's screen is still mounted when the `DELETE` answers, and the caller navigates only afterwards (DL-010). `removeQueries` drops the walk's entry without telling the screen's observer, so nothing rebuilds the query and no `GET` goes out. `invalidateQueries` or a refetch would ask for a walk that is already gone, and its Not found would flash before the journal. Removing the entry, rather than leaving it, is also what makes the walk's address show Not found afterwards instead of the cached walk. The `AC3` test counts the `GET`s of the walk after the `DELETE`.

### DEC-WEB-026 — The expiry handler gets the `QueryClient` it clears

`apps/web/src/api/sessions/session-expiry.effects.ts`

The `QueryClient` is built with the caches that report a 401, so the handler they call can't import the `QueryClient` back without a cycle. `queryClient` hands itself over as an argument instead. The router isn't known to the data layer (DL-010), so `main.tsx` registers the function that re-runs the guards, as it does for a session that changed in another tab.

### DEC-WEB-027 — The home tab is decided by the match's path

`apps/web/src/features/app-shell/page-title-host.tsx`

Under the journal layout the home route's ID is `/_journal/`, not `/`. Checking `fullPath === '/'` keeps the home tab reading "Wandr" (flows §4) whatever layout wraps it.

### DEC-WEB-028 — A 401 from the session check means signed out

`apps/web/src/api/sessions/queries.ts`

The session query catches only an `ApiError` with status 401 and resolves to `null`, so the guards read "signed out" as data. Any other failure throws as usual and shows the error screen, so nothing private renders without a confirmed session.

### DEC-WEB-029 — The session changes only through its own mutations

`apps/web/src/api/sessions/queries.ts`, `apps/web/src/api/sessions/use-sign-in.ts`, `apps/web/src/api/sessions/use-sign-up.ts`, `apps/web/src/api/sessions/use-sign-out.ts`

The session query has `staleTime: Infinity`. Sign-in and sign-up write the returned session into its cache, and sign-out clears the whole cache: nothing one account cached may outlive its session in the tab.

### DEC-WEB-030 — Requests fail at once while offline

`apps/web/src/api/query-client.ts`

Queries and mutations use `networkMode: 'always'`, and queries don't retry while the browser is offline. TanStack Query's default would pause the request and leave a loading mark or a spinning button up until the network came back.

### DEC-WEB-031 — Other tabs follow a session change

`apps/web/src/api/sessions/session-channel.effects.ts`, `apps/web/src/main.tsx`

Sign-in, sign-up and sign-out post on a `BroadcastChannel`, and every other tab clears its cache and runs `router.invalidate()`, so its guards run again against the new session. Invalidating the query alone wouldn't do it: the guards use `ensureQueryData`, which answers from the cache.

### DEC-WEB-032 — `ApiError` carries the API's error body

`apps/web/src/api/client.ts`

The forms need the API's `issues` and `message` to show each error where it belongs, so `unwrap` passes the response's `ErrorBody` into `ApiError`.

### DEC-WEB-033 — A failed session check on Sign in or Sign up counts as signed out

`apps/web/src/routes/sign-in.tsx`, `apps/web/src/routes/sign-up.tsx`

On a journal page a 5xx or network failure shows the error screen. On Sign in and Sign up it shows the form instead: the API decides once the credentials arrive, and an error page there would leave no way in.

### DEC-WEB-034 — Fallback screens inside the layout add no second `<main>`

`apps/web/src/components/main-landmark.tsx`, `apps/web/src/components/page-frame.tsx`

On their own, the error, not found and loading screens get a `<main>` as tall as the screen. Inside the journal layout they render in the layout's `<main>`, in the space under the header, so a journal page that fails still has one main landmark.

### DEC-WEB-035 — Signing out lands on Sign in without `redirect`

`apps/web/src/features/journal/journal-layout.tsx`

The walker chose to leave, so signing back in starts at the journal rather than the page they signed out from.

### DEC-WEB-036 — A `redirect` is kept only if it stays in the app

`apps/web/src/lib/safe-redirect.utils.ts`, `apps/web/src/features/auth/sign-in-screen.tsx`

The value must start with `/` and parse with `new URL` to this origin, which already rejects `//evil.example`, `/\evil.example` and a slash followed by a tab or newline. A parsed path that still starts with `//` is rejected too, since it leaves the app when followed. So is a path to Sign in or Sign up, compared decoded and lowercased, so signing in can't loop.

### DEC-WEB-037 — A `$` in a redirect's path is escaped

`apps/web/src/lib/safe-redirect.utils.ts`

`navigate({ href })` reads `$` in a path as a parameter, so `/walks/$abc` would land on `/walks/undefined`. Every `$` becomes `%24`.

### DEC-WEB-038 — Sign up ignores `redirect`

`apps/web/src/routes/sign-up.tsx`

A new account has nothing to go back to, so it always lands on the empty journal (#33 AC1, flows §3.1).

### DEC-WEB-039 — Forms check on the first submit, then as you type

`apps/web/src/features/auth/credentials-form.tsx`, `apps/web/src/features/walk/new-walk-form.tsx`

Nothing is flagged while a form is being filled in. The first submit checks every field, and from then on each field is checked as it's typed in, so its error clears as soon as the value is valid.

### DEC-WEB-040 — A form sends once until the answer arrives

`apps/web/src/features/auth/credentials-form.tsx`, `apps/web/src/features/walk/new-walk-form.tsx`

While sending, the submit button is disabled with a `Spinner`, and a second submit, from **Enter** for instance, sends nothing.

### DEC-WEB-041 — Being offline has its own copy

`apps/web/src/lib/offline.constants.ts`, `apps/web/src/features/app-shell/offline-banner.tsx`, `apps/web/src/features/app-shell/error-screen.tsx`

"Couldn't save" or "This page didn't load" would send the walker looking for a fault that isn't there. Offline, a banner says "You're offline.", a failed action says "You're offline. Connect and try again." and a page that can't load says the same as its heading and line.

### DEC-WEB-042 — The color scheme follows the system

`apps/web/src/index.css`

The app switches between light and dark with `prefers-color-scheme`. There is no in-app switch.

### DEC-WEB-043 — Updates to one walk run one at a time

`apps/web/src/api/walks/use-update-walk.ts`

The update mutation has a `scope` per walk, so an older response never overwrites a newer one in the cache.

### DEC-WEB-044 — Walk writes fill `detail` and invalidate `list`

`apps/web/src/api/walks/use-create-walk.ts`, `apps/web/src/api/walks/use-update-walk.ts`, `apps/web/src/api/walks/use-delete-walk.ts`

Create and update put the returned walk in its `detail` entry, since the API answers with the whole walk (DEC-API-022). All three invalidate `list`, which has no reader until #48; the invalidation is written now so it can't be forgotten then.

### DEC-WEB-045 — Today is the walker's local day

`apps/web/src/features/walk/today.utils.ts`

The day comes from `getFullYear()`, `getMonth()` and `getDate()`, never `toISOString()`, which gives the UTC day and is wrong in the evening west of Greenwich.

### DEC-WEB-046 — A saved new walk replaces the form and opens in Add find

`apps/web/src/features/walk/new-walk-form.tsx`, `apps/web/src/features/walk/new-walk-form.constants.ts`, `apps/web/src/features/walk/tools.utils.ts`

Success replaces the history entry with the walk's address, so Back doesn't return to a filled form. The navigation passes `tool: 'add-find'` in its history state, read once as the initial tool, so the address stays the walk's own. Reloading that entry may open in Add find again.

### DEC-WEB-047 — The title and the date save on their own

`apps/web/src/features/walk/walk-details.tsx`, `apps/web/src/features/walk/walk-details.utils.ts`, `apps/web/src/features/walk/walk-details.constants.ts`

A field saves when focus leaves it or on **Enter**, if its trimmed value differs from the saved one, and `PATCH` sends only the changed fields. Typing in the date never saves by itself: a half-typed year is already a valid date. An invalid value shows the contract's message and isn't sent, **Escape** puts the saved value back, and **Try again** resends every valid field that still differs. A 404 throws to the walk's Not found.

### DEC-WEB-048 — The walk screen's DOM order follows the keyboard path

`apps/web/src/features/walk/walk-screen.tsx`

The DOM order is flows §5's tab order: nav, title, date, tools, map, finds, **Delete walk**. CSS places each part where the phone and wide layouts need it.

### DEC-WEB-049 — One header per page

`apps/web/src/features/journal/journal-layout.tsx`

The journal keeps the "Wandr" header; a walk's pages, in every state, show **← Journal** and Sign out instead, never both (flows §1). The layout owns both headers, so Sign out keeps its behavior and errors in one place.

### DEC-WEB-050 — Escape returns to View unless something else takes it

`apps/web/src/features/walk/editor-tools.utils.ts`

From a text or date field or an open dialog, **Escape** only reverts the field or closes the dialog. Anywhere else it returns to the View tool.

### DEC-WEB-051 — Add find edits nothing until #39

`apps/web/src/features/walk/walk-map.utils.ts`

A tap places nothing and a dragged find returns to its place. Adding and moving finds is #39's.

### DEC-WEB-052 — Find markers stay out of the Tab order

`apps/web/src/components/map/find-marker.tsx`

A marker does nothing until #39 gives it something to open, and a stop that does nothing only lengthens the keyboard path.

### DEC-WEB-053 — A walk already gone counts as deleted

`apps/web/src/api/walks/use-delete-walk.ts`

A 404 on delete means the walk isn't there, which is what the walker asked for, so it succeeds like a 204.

### DEC-WEB-054 — The delete dialog opens on Cancel and leaves without a flash

`apps/web/src/features/walk/delete-walk-dialog.tsx`, `apps/web/src/features/walk/delete-walk-confirm.tsx`

Focus opens on **Cancel**, so a stray **Enter** doesn't delete. Success goes to `/`, replacing the history entry, and the walk's Not found never shows on the way (DEC-WEB-025).

### DEC-WEB-055 — The walk's loading screen is announced once

`apps/web/src/features/walk/walk-pending.tsx`

The skeletons are `aria-hidden` and a visually hidden "Loading" sits inside the `aria-busy` region, so a screen reader hears one word instead of every placeholder.

### DEC-WEB-056 — A 401 mid-visit ends the visit

`apps/web/src/api/query-client.ts`, `apps/web/src/api/sessions/session-expiry.effects.ts`, `apps/web/src/main.tsx`, `apps/web/src/api/walks/use-create-walk.ts`, `apps/web/src/api/walks/use-update-walk.ts`

A query or mutation that fails with 401 while the cache holds a session clears the cache and re-runs the guards, which send the walker to Sign in with a `redirect` to the same page. The condition leaves a wrong password on Sign in, also a 401 with no session, as it is. It's handled once in the data layer, and `main.tsx` re-runs the guards (DL-010). A save that answers after the session is gone writes nothing, so it can't repopulate the cleared cache. An edit that hit the 401 is lost, accepted.
