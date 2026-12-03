# The commit message

[Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/). Keep each part only when it applies, with one blank line between header, body and footers:

```
<type>(<scope>)!: <subject>

<body>

BREAKING CHANGE: <what breaks and for whom>
Refs: #<issue>
```

## Parts

- **type**: the one the change fits, from [Types](#types).
- **scope**: a noun naming the area touched (`api`, `web`, `auth`, `sdlc`, `skills`, `adr`…), from the repo's layout and history. When the change spans the repo, the header is `<type>: <subject>`.
- **`!`** and **`BREAKING CHANGE:`**: both, when the diff breaks a public contract for its existing callers (an API route, a schema, a shared type, an export).
- **subject**: imperative and lowercase, saying what the change does for the code or its users. With a `task`, it ends with the ID in parentheses: `feat(auth): login returns a session (T2)`.
- **body**: the `why`, in one to three sentences wrapped at 72. It exists only when the caller gave a `why`.
- **`Refs:`**: present when the caller gave an `issue`.

## Types

`wandr:branch-name` takes its types from this table too, and both skills' scripts read it.

| Type | The change |
| --- | --- |
| `feat` | new behavior for a user or a caller |
| `fix` | a bug fixed |
| `refactor` | structure changed, behavior kept |
| `perf` | the same behavior, faster or lighter |
| `test` | tests only |
| `docs` | documentation only, ADRs included |
| `build` | dependencies, packaging, build tooling |
| `ci` | the CI pipeline |
| `chore` | the rest (repo config, skills, housekeeping) |
