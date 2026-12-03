# The branch name

```
<type>/<number>-<slug>
```

- **type**: the type `wandr:commit-name` would give the work, from the Types table in `.claude/skills/wandr/skills/commit-name/template.md`, judged by the issue's labels. `feat` when they point to none.
- **number**: the issue's number.
- **slug**: 2 to 5 content words from the title, lowercase English ASCII, joined by `-`.

Example: issue #42 "Lock the account after five failed sign-ins" → `feat/42-lock-account-after-failed-sign-ins`.
