---
name: commit-name
description: Write a commit message. Use for every non-merge commit, in every stage.
argument-hint: "[issue=<n>] [task=<id>] [why=\"<one line>\"]"
model: haiku
context: fork
---

The message follows [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).

Read what is staged with `git diff --staged`, and `git log --oneline -15` to match the repo's voice. The caller may pass:

- `issue`: the issue the work belongs to.
- `task`: the plan's task or finding ID (`T2`, `F1`).
- `why`: the reason for the change, which the diff can't show.

Return only the message; the caller commits it and appends its own trailers:

```
<type>(<scope>)!: <subject>

<body>

BREAKING CHANGE: <what breaks and for whom>
Refs: #<issue>
```

Keep each part only when it applies, with one blank line between header, body and footers.

- **type**, the one the change fits:
  - `feat`: new behavior for a user or a caller.
  - `fix`: a bug fixed.
  - `refactor`: structure changed, behavior kept.
  - `perf`: the same behavior, faster or lighter.
  - `test`: tests only.
  - `docs`: documentation only, ADRs included.
  - `build`: dependencies, packaging, build tooling.
  - `ci`: the CI pipeline.
  - `chore`: the rest (repo config, skills, housekeeping).
- **scope**: a noun naming the area touched (`api`, `web`, `auth`, `sdlc`, `skills`, `adr`…), from the repo's layout and history. When the change spans the repo, the header is `<type>: <subject>`.
- **`!`** and **`BREAKING CHANGE:`**: both, when the diff breaks a public contract for its existing callers (an API route, a schema, a shared type, an export).
- **subject**: imperative and lowercase, saying what the change does for the code or its users. With a `task`, it ends with the ID in parentheses: `feat(auth): login returns a session (T2)`.
- **body**: the `why`, in one to three sentences wrapped at 72. It exists only when the caller gave a `why`.
- **`Refs:`**: present when the caller gave an `issue`.

Done when the header is at most 72 characters and this prints `ok`:

```bash
grep -Eq '^(feat|fix|refactor|perf|test|docs|build|ci|chore)(\([a-z0-9-]+\))?!?: [^ ].*[^.]$' <<'EOF' && echo ok
<header>
EOF
```
