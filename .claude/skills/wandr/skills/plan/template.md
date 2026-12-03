<!--
The plan template. Copy everything below the comment into plan.md.
Delete every section that doesn't apply; a section is never filled with "N/A".
Each section's comment says when the section is kept and what goes in it; delete the comments.

Paths and snippets: module and file paths are allowed. Snippets only for contracts, schemas or types;
never line numbers or function bodies.

The task. A vertical slice (tracer bullet): a narrow but complete path through every layer it needs,
that leaves the system green and is verifiable on its own. The hard limit: it fits in one fresh context window.
Symptoms that a task is too big:
  - its title needs an "and": it's two tasks;
  - it touches two subsystems that don't depend on each other (e.g. auth and billing);
  - it touches more than ~5 files.
Wide refactors are the exception: a mechanical change whose blast radius fans across the codebase
(rename a column, retype a shared symbol) is sequenced as expand (new form beside the old)
→ migrate (call sites in batches, each green) → contract (delete the old form, blocked by every batch).

Abridged example (issue #42):

  ## Assumptions
  A1. "Lock after 5 attempts" counts per email, not per IP. → inbox #1

  ## Tasks
  ### T1 · Prefactor: extract `requireSession` from the login handler
  - Closes: — (prefactor)
  - Blocked by: —
  - Proof: `auth` unit seam (existing)
  - Files likely touched: `apps/api/src/auth/session.ts`, `apps/api/src/routes/login.ts`
  - Done when: current tests green, no behavior change

  ### T2 · Login returns a session
  - Closes: AC1, D1
  - Blocked by: T1
  - Proof: `api` e2e seam
  - Files likely touched: `apps/api/src/auth/session.ts`, `apps/api/src/routes/login.ts`

  ## Coverage
  AC1→T2 · D1→T2
-->
Status: drafting · Issue: [moralesbang/wandr#N](https://github.com/moralesbang/wandr/issues/N) · Spec: spec.md

# <issue title>

## Plan decisions
<!-- Optional. The *how* the spec left open: technical, structure, sequencing. Give the trade-off.
Mark **ADR candidate** only when it is hard to reverse, surprising without context and the result of a real trade-off. -->

- **P1 · <short name>.** <the decision>. Trade-off: <what we gave up, and why>.

## Assumptions
<!-- Optional. The most conservative reading of a *what* the spec left open, each linked to the inbox entry you appended. -->

A1. <reading chosen> → inbox #<n>

## Tasks
<!-- Required. Order: prefactors and spikes first, then dependencies satisfied, then riskiest first; every task leaves the system green.
Closes cites spec IDs (AC, E, D) and never restates them. "Done when" only for a task that closes nothing (prefactor, spike).
A spike is time-boxed and names the default taken if it doesn't conclude.
Files likely touched in backticks: plan.py reads them to find the tasks that can run in parallel. -->

### T1 · <title>
- Closes: <AC1, E1, D1 | — (prefactor) | — (spike)>
- Blocked by: <T… | —>
- Proof: <the seam that proves it>
- Files likely touched: `<path>`, `<path>`
- Done when: <one line, prefactor and spike only>

## Coverage
<!-- Required. Every AC, edge case and decision of the spec → the task that closes it. -->

AC1→T1 · E1→T1 · D1→T1
