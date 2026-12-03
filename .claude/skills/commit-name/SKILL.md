---
name: commit-name
description: Write the message for a commit. Use for every commit that is not a merge, in every stage.
argument-hint: "[issue=<n>] [task=<id>] [why=\"<one line>\"]"
model: haiku
context: fork
---

The message follows [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).

Read what is staged with `git diff --staged`, and the last commits with `git log --oneline -15` to match their voice. The caller may pass, all optional:

- `issue`: the issue the work belongs to.
- `task`: the plan's task or finding ID (`T2`, `F1`).
- `why`: one line on the reason for the change, which the diff can't show.

Return the message, nothing else:

```
<type>(<scope>)!: <subject>

<body>

BREAKING CHANGE: <what breaks and for whom>
Refs: #<issue>
```

- **type**: the one the change fits:
  - `feat`: new behavior for a user or a caller.
  - `fix`: a bug fixed.
  - `refactor`: structure changed, behavior kept.
  - `perf`: the same behavior, faster or lighter.
  - `test`: tests only.
  - `docs`: documentation only, ADRs included.
  - `build`: dependencies, packaging, build tooling.
  - `ci`: the CI pipeline.
  - `chore`: everything else (repo config, skills, housekeeping).
- **scope**: a noun naming the area touched (`api`, `web`, `auth`, `sdlc`, `skills`, `adr`…), taken from the repo's layout and history. Omit it, with its parentheses, when the change spans the repo.
- **`!`** and the **`BREAKING CHANGE:`** footer: both, only when the diff breaks a public contract for its existing callers (an API route, a schema, a shared type, a removed export).
- **subject**: imperative, lowercase, no final period. Say what the change does, not which files it touches. With a `task`, end it with the ID in parentheses: `feat(auth): login returns a session (T2)`.
- **body**: the `why`, rewritten in one to three sentences and wrapped at 72. Without a `why`, no body.
- **`Refs:`**: the footer, only with an `issue`.

Keep each part only when it applies, with one blank line between header, body and footers. Leave out any `Co-Authored-By`: the caller adds it.

Done when the header is at most 72 characters and this prints `ok`:

```bash
printf '%s' '<header>' | grep -Eq '^(feat|fix|refactor|perf|test|docs|build|ci|chore)(\([a-z0-9-]+\))?!?: [^ ].*[^.]$' && echo ok
```

Commit nothing: the caller commits with the message.
