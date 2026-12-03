---
name: delete-comment
description: Classify the comments still in the code, give each one a home or delete it, and lower the no-comments baseline.
disable-model-invocation: true
---

Code says what it does; `docs/adr/` says why, when the why is worth keeping. Comments are banned by `wandr/no-comments` (comments CMT-001), except tool directives and licenses. Files that still hold comments are listed in that rule's `baseline` in `.oxlintrc.json`, and the baseline only goes down.

1. **Inventory.** Set the scope: the files the user named, or else every file in the rule's `baseline`. Also search the files lint doesn't parse (CSS, YAML, shell, `Dockerfile`, HTML) for comments. Done when you have a list of every comment in scope, with its file and line.

2. **Classify** each comment as exactly one of:
   - **tautology**: it repeats what the code says.
   - **stale**: it describes code that no longer looks that way.
   - **excuse**: it apologises for a hack, a workaround or a known gap ("for now", "until", "TODO", "accepted for the MVP").
   - **decision record**: it holds, or points to, the reason a choice was made.

   Show the user the table (file, line, class, what you'll do) before changing anything. Done when every comment has a class.

3. **Act**, per class:
   - **tautology**, **stale**: delete it.
   - **excuse**: delete it, and file one GitHub issue per hack with `gh issue create`, saying what is wrong and where. Confirm the list of issues with the user before creating them.
   - **decision record**: write an ADR with the `adr` skill only when it passes the bar (hard to reverse, surprising without context, a real trade-off). Otherwise delete it. When the reason is something the code can carry, carry it there instead: a name, an extracted function, a type, a test.

   Done when no comment in scope remains, except tool directives and licenses.

4. **Ratchet.** Lower each touched file's count in the `baseline` of `wandr/no-comments` in `.oxlintrc.json` to what it holds now, and remove the entries that reach 0. Done when `bun run lint`, `bun run format:check` and `bun run typecheck` pass.
