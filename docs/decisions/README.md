# Decisions

Why a piece of code is written the way it is, when [`05-architecture.md`](../05-architecture.md), a spec and the [standards](../../knowledge/README.md) don't already say. Code points here with a `Why:` comment ([comments CMT-002](../../knowledge/standards/comments.md#cmt-002--a-comment-is-a-reference-a-directive-or-a-license)); nothing else in the code explains itself.

## Areas

| File | ID prefix | Code it explains |
| --- | --- | --- |
| [`web.md`](web.md) | `DEC-WEB-` | `apps/web/src/**`, `apps/web/index.html`, `apps/web/scripts/**` |
| [`api.md`](api.md) | `DEC-API-` | `apps/api/**`, `packages/contract/**`, `packages/sharing/**` |
| [`e2e.md`](e2e.md) | `DEC-E2E-` | `apps/web/e2e/**` |
| [`workspace.md`](workspace.md) | `DEC-WS-` | `Dockerfile`, `docker-compose.yml`, `.github/**`, `packages/oxlint-plugin-wandr/**`, root config |

## Entries

```md
### DEC-WEB-001 — `$` in a redirect path is escaped

`apps/web/src/lib/safe-redirect.ts`

The router reads `$` in a path as a parameter to fill in, so a redirect to `/walks/$id` would land on another page.
```

- The heading is the ID and a title naming the decision, not the code.
- The line under it lists the files whose `Why:` comments point here.
- The body is the reason: the constraint, the bug it avoids, the option rejected and why. One or two short paragraphs.
- IDs are numbered in order within an area and never reused. Entries are sorted by ID.
- An entry lives as long as a reference to it does ([comments CMT-004](../../knowledge/standards/comments.md#cmt-004--references-and-entries-stay-connected)). A reason that grows into architecture moves to `05-architecture.md`, and its references move with it.
