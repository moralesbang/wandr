---
name: branch-name
description: Name a git branch from a GitHub issue. Use whenever a stage needs a new branch for an issue.
model: haiku
context: fork
---

Read the issue with `gh issue view <number> --json number,title,labels,body`.

Return only the name, one line: `<type>/<number>-<slug>`. The caller creates the branch.

- **type**: the type `commit-name` would give the work, from its list in `.claude/skills/wandr/skills/commit-name/SKILL.md`, judged by the issue's labels. `feat` when they point to none.
- **slug**: 2 to 5 content words from the title, lowercase English ASCII, joined by `-`.

Example: issue #42 "Lock the account after five failed sign-ins" → `feat/42-lock-account-after-failed-sign-ins`.

Done when the name is at most 50 characters and `git check-ref-format --branch <name>` accepts it.
