# Decisions — Web

Entries `DEC-WEB-*`, in the format of the [README](README.md#entries).

### DEC-WEB-001 — The PNG icons are generated from the SVGs

`apps/web/scripts/build-icons.sh`

Every PNG icon is rendered from `favicon.svg` or `icons/mark-bleed.svg`, so no size can drift from the mark. A change goes into the SVG and the script runs again; a PNG edited by hand is lost the next time it runs. The script needs ImageMagick (`magick`).

### DEC-WEB-002 — Queries retry only what asking again can change

`apps/web/src/api/query-client.ts`

A 4xx answers the same request the same way every time, and `unwrap` throws a 404 as the Router's `notFound()` instead of an `ApiError`, so the rule checks for both. Retrying it only delays the screen that says so. A 5xx or a dropped connection can pass, so a query asks up to twice more before it fails. Offline, a retry can't succeed and only keeps the visitor waiting (SPEC-auth-screens D2).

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

What failed, a message or a stack, is no use to a reader. The screen says the page didn't load and offers Try again; offline it says that's why (SPEC-auth-screens D6), and Try again works once the connection is back.

### DEC-WEB-011 — The offline banner's live region is always rendered

`apps/web/src/features/app-shell/offline-banner.tsx`

A screen reader announces a change inside a live region that is already in the page. The `status` element is always rendered and only its message comes and goes, so the message is announced when it appears.

### DEC-WEB-012 — A message never moves what's below it

`apps/web/src/features/app-shell/offline-banner.tsx`, `apps/web/src/components/form-field.tsx`

A message that pushes the page down moves what's under the pointer, and a press that starts on a button and ends off it loses the click. The offline banner floats at the bottom of the screen, and a field keeps the line for its error even when it's empty, so an error appearing or clearing never moves the fields and the button below it.

### DEC-WEB-013 — The credentials form submits while invalid

`apps/web/src/features/auth/credentials-form.tsx`

By default TanStack Form ignores a submit while the form is invalid, so only the first failed submit would move focus to the first field with an error. With `canSubmitWhenInvalid` every submit runs the checks again, and each failed one moves focus (SPEC-auth-screens D6).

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
