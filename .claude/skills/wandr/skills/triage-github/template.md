# The triage report

Fill every section, in this order, with these headings. A section with nothing to show says `none`.

```
## Next
#<n> <title> — <ready | needs-definition>
Why: <its place in the order: the epic and milestone it belongs to>.
Missing: <each gap, separated by ;>

## Alternative
#<n> <title> — <ready | needs-definition>
Why: …
Missing: …

## Skipped
#<n> <title> — <in progress | in review | blocked by #m>

## Pending
- #<n>: <no status | no type>
```

- **Missing** appears only under a `needs-definition` verdict.
- **Skipped** and **Pending** take one line per `skipped:` and `*-pending:` line the script printed.
- With no issue left to take, `## Next` reads `none — no issue left to take`, and `## Alternative` reads `none`.

Example:

```
## Next
#46 [Web] Walk screen — ready
Why: first untaken sub-issue of E4 #44, in v0.1 — Private journal.

## Alternative
#48 [API] Saved walks list — needs-definition
Why: next untaken sub-issue, first of E5 #47, in v0.1 — Private journal.
Missing: AC3 names no test; no Out of scope section.

## Skipped
#43 [Web] Photo in a find — in review

## Pending
- #46: no type
```
