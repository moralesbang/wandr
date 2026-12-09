<!--
Two fixed shapes: the report the verifier returns, and the brief Verify sends it.

The report. `verify.py begin` writes the status line; the verifier returns everything from `## Verdicts` on,
which goes below it unchanged. `verify.py close` sets the status last, from the findings: never by hand.
Build's one-shot path reads each `### F… · …` heading into a line of todo.md: keep the heading exactly
`### F<k> · <not met | unproven> · <item>`, with the middle dot.

Abridged example (issue #42):

  Status: fixes-needed · Issue: [moralesbang/wandr#42](https://github.com/moralesbang/wandr/issues/42) · Spec: spec.md

  ## Verdicts
  | Item | Verdict | Evidence |
  | --- | --- | --- |
  | AC1 | met | `api` e2e: "login returns a session" |
  | AC2 | met | `api` e2e: "expired session → 401" |
  | AC3 | not met | → F1 |
  | E2 | unproven | → F2 |
  | D1 | met | `auth` exposes `requireSession` |

  ## Findings
  ### F1 · not met · AC3
  - What: the lock counts attempts per IP; D2 decided per email.
  - Where: `apps/api/src/auth/`

  ### F2 · unproven · E2
  - What: concurrent logins seem handled, but no test at the `auth` unit seam asserts it.
-->

## Report

The shape of `verification-report.md`. Delete the comments.

```markdown
Status: verifying · Issue: [moralesbang/wandr#N](https://github.com/moralesbang/wandr/issues/N) · Spec: spec.md · Commit: <full SHA>

## Verdicts
<!-- Required. One row per AC of the issue, and per AC, edge case and decision of the spec (Added ACs included), in that order.
Evidence for `met`: the test that asserts it, by seam and name; for a decision with no test, the code that follows it.
Evidence for `not met` and `unproven`: only the finding, as `→ F1`. -->

| Item | Verdict | Evidence |
| --- | --- | --- |
| AC1 | met | <seam>: "<test name>" |
| E1 | unproven | → F1 |

## Findings
<!-- Only when some item is not met or unproven; otherwise delete the section. Numbered F1, F2… with no gaps.
One finding per problem Build can fix without reopening the spec; it may name several items ("AC3, D2") when one fix closes them all.
What: what is wrong, against which AC or decision; never the fix. Where: the module or file, never line numbers. -->

### F1 · <not met | unproven> · <item>
- What: <what the code does, or what no test asserts, against the spec>
- Where: `<module or file>`
```

## Verifier brief

<!-- Step 4. To a `wandr:verifier` subagent, without a name. Paths are absolute. The issue is pasted verbatim, never summarized. -->

You verify the work of issue #<n>.

- Working directory: `<abs path of the job's worktree>`, on branch `<job-branch>`.
- Diff: `<range from verify.py begin>`
- Spec: `<abs job folder>/spec.md`
- Inbox (read only, to avoid repeats): `<abs job folder>/inbox.md`

### The issue

<the output of `gh issue view <n> --json title,body`, verbatim>
