# Decisions — End-to-end tests

Entries `DEC-E2E-*`, in the format of the [README](README.md#entries).

### DEC-E2E-001 — A test waits 20 seconds for an error screen

`apps/web/e2e/auth.spec.ts`, `apps/web/e2e/fallbacks.spec.ts`

The app tries again before it shows an error: a query retries a 5xx or a dropped connection (DEC-WEB-002), and the router reloads the document once when a page's code fails to download. Playwright's default wait of 5 seconds can end before either gives up, so a test that expects the error screen waits 20 seconds.

### DEC-E2E-002 — WebKit tests move focus the way Safari does

`apps/web/e2e/auth.spec.ts`, `apps/web/e2e/route-point-keyboard.spec.ts`

Safari leaves links out of the Tab order unless the visitor turns that on, and Option-Tab is how its users reach them, so in WebKit a test presses `Alt+Tab` to reach a link. Safari doesn't focus a button on click either, so a test that clicks a point and then presses a key focuses the point first.

### DEC-E2E-003 — A page fails to load by blocking only its own code

`apps/web/e2e/fallbacks.spec.ts`

The tests check the fallback screens, the journal layout and the rest of the app around a page that failed, so those must still load. Blocking every script would break them too. A test blocks only the chunks that one page downloads: the route editor's, found by comparing its scripts with the status page's and the signed-in journal's, or the journal page's own chunk, told from the layout's by its text.

### DEC-E2E-004 — The offline page test starts from Not found

`apps/web/e2e/offline.spec.ts`

Not found renders without asking the API, so the session is still unknown when the visitor follows its link to the journal. The journal's guard then has to ask for the session while offline, which is the failure the test needs. A page that had already checked the session would answer the guard from the cache.

### DEC-E2E-005 — Backspace is kept from leaving the page in WebKit

`apps/web/e2e/route-point-keyboard.spec.ts`

WebKit goes back in history on Backspace outside a text field, which would unload the page the test still has to read. A `keydown` listener added after the app's own prevents only that default, and leaves what the app does with the key as it is.

### DEC-E2E-006 — A case that expects no deletion first deletes with the same key

`apps/web/e2e/route-point-keyboard.spec.ts`

A test that expects a key to remove nothing also passes when the key never removes anything. Each such case first deletes a point with the same key in the Route tool, so it fails if the key stops working altogether.

### DEC-E2E-007 — The delete-point test taps Point 5

`apps/web/e2e/route-point-keyboard.spec.ts`

The tests run at phone size, where Point 3 of the sample route lies beyond the map's edge and can't be tapped. The test that taps a point before pressing a key taps Point 5 instead.

### DEC-E2E-008 — Every end-to-end account has a fresh email

`apps/web/e2e/support/accounts.ts`

The end-to-end tests share one running API and its database, which nothing empties between tests, and failed sign-ins are throttled by email (DEC-API-018). A new email for every account keeps each test independent of the others' data and of the throttle.

### DEC-E2E-009 — A held request is tested through an in-app navigation

`apps/web/e2e/support/navigation.ts`

On a page load the router shows the app's Contour mark until the journal layout's own match is ready, so a request held on a direct load never reaches the screen's skeletons (flows §4). Navigating inside the loaded app keeps the layout and its header, which is how a walker reaches a walk. The helper pushes the address and lets the router read it.

### DEC-E2E-010 — The end-to-end tests run over HTTPS

`apps/web/playwright.config.ts`, `apps/web/e2e/support/certificate.ts`, `apps/api/src/env.ts`

WebKit on Linux drops a `Secure` cookie set over `http://localhost`, and the cookie stays `Secure` everywhere (DEC-API-016). The API serves TLS when the optional `TLS_CERT_FILE` and `TLS_KEY_FILE` are set; production never sets them, since Railway terminates TLS. Playwright's web server command generates a throwaway self-signed certificate before it starts the API: a `globalSetup` runs after the web server, too late.

### DEC-E2E-011 — Finds and route are injected into the walk's response

`apps/web/e2e/support/walks.ts`

No API adds finds or route points yet (#38, #39). `addToWalkResponse` adds them to the walk's `GET` response, so the screen's list of finds and its map can be tested now.
