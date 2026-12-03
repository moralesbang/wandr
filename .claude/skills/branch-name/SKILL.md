---
name: branch-name
description: Name a git branch from a GitHub issue. Use whenever a stage needs a new branch for an issue.
model: haiku
context: fork
---

Read the issue with `gh issue view <number> --json number,title,labels,body`.

Return one line, nothing else: `<type>/<number>-<slug>`.

- **type**: the type the issue's labels point to, from the same set as `commit-name`: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`. With no clear label, `feat`.
- **slug**: 2 to 5 lowercase English words from the title, joined by `-`, ASCII only, no articles.

Example: issue #42 "Lock the account after five failed sign-ins" → `feat/42-lock-account-after-failed-sign-ins`.

Done when the name is at most 50 characters and `git check-ref-format --branch <name>` accepts it. Create nothing: the caller decides what to do with the name.
