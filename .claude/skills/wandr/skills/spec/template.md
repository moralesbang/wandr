<!--
The spec template. Copy everything below the comment into spec.md.
Delete every section that doesn't apply; a section is never filled with "N/A".
Each section's comment says when the section is kept and what goes in it; delete the notes.

Paths and snippets: module and file paths are allowed. Snippets only for contracts, schemas or types:
the decision itself, never its implementation, line numbers or function bodies.
  ❌ "In apps/api/src/auth/session.ts:42, validateSession() runs if (row.expiresAt < now) await db.delete(...)."
  ✅ "The auth module exposes requireSession. An expired session that arrives with a request is deleted then, and the request gets 401."
  ✅ Credentials = { email, password }, or a table of routes.
-->
Status: drafting · Issue: [moralesbang/wandr#N](https://github.com/moralesbang/wandr/issues/N)

# <issue title>

## Decisions
<!-- Required. Contracts, schema, error bodies, behavior. One per D-number. Give the trade-off when there was one.
Mark **ADR candidate** only when the decision is hard to reverse, surprising without context and the result of a real trade-off. -->

- **D1 · <short name>.** <the decision>. Trade-off: <what we gave up, and why>. **ADR candidate**

## Assumptions
<!-- Optional. The defaults you chose instead of asking, for the human to correct. -->

- A1 · <default chosen>

## Edge cases & failures
<!-- Required. Invalid input, concurrency, permissions, empty states… Each one maps to a test in Testing decisions. -->

- **E1 · <case>.** <expected behavior>

## Testing decisions
<!-- Required. Every AC (cited by number, never restated) and every edge case → the seam that proves it.
Prefer existing seams and the highest one; the fewer seams, the better (ideally one). -->

| Proves | Seam |
| --- | --- |
| AC1 | <seam> |
| E1 | <seam> |

## Clarifications
<!-- Kept when there were questions. Q → A, in the order asked. -->

- Q: <question> → A: <answer>

## Added acceptance criteria
<!-- Optional. Only ACs the human approved in chat. Continue the issue's numbering. -->

- AC<n+1> · <criterion> *(added by spec)*

## Out of scope
<!-- Optional. Only what the spec adds to the issue's own out of scope. -->

## Risks & rabbit holes
<!-- Optional. Known traps and how to avoid them, so Build doesn't get derailed. -->
