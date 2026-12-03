---
name: commit-name
description: Write the message for a commit. Use for every commit, in every stage.
model: haiku
context: fork
---

Read what is staged with `git diff --staged`, and the last commits with `git log --oneline -15` to match their voice.

Return the message, nothing else:

```
<type>(<scope>): <subject>

<body>
```

- **type**: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`.
- **scope**: the area touched (`web`, `api`, `auth`, `sdlc`, `skills`…), or the issue (`#37`) when the work is a job's. Omit it when the change spans the repo.
- **subject**: imperative, lowercase, no final period, at most 72 characters with the prefix. Say what the change does, not which files it touches. When the caller gives a task ID, end the subject with it: `feat(auth): login returns a session (T2)`.
- **body**: only when the subject can't carry the why. Wrapped at 72.

Done when the subject reads as one complete change. Commit nothing: the caller commits with the message.
