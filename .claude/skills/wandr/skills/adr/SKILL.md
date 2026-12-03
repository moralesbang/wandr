---
name: adr
description: Writes an architecture decision record in docs/adr/. Use when a decision is marked ADR candidate, or when a reason found in the code passes the ADR bar.
---

An ADR is the part of a decision that outlives the job. Run from the worktree the ADR is committed in.

1. **Bar.** The decision is **hard to reverse**, **surprising without context** and **the result of a real trade-off**. When one of the three is missing, write no ADR and tell the caller which one. Done when all three hold.

2. **Number.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/adr/scripts/adr.py next
   ```

   Done when it ends on `ok` and you hold its `number`. The number is provisional: Ship renumbers it on a clash with `main`.

3. **Write** `docs/adr/<number>-<slug>.md`, the slug being the title in kebab case, by filling `template.md` (in this skill's folder). Done when the file reads on its own to someone who never saw the code, the issue or the conversation.

4. **Supersede.** When the decision replaces an older ADR, list the old one under Considered Options with why it lost, and delete the old file. Done when no ADR in `docs/adr/` states the replaced decision.

5. **Check.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/adr/scripts/adr.py check docs/adr/<number>-<slug>.md
   ```

   Fix every `fail:` and rerun. Done when it ends on `ok`.

6. **Commit** with `wandr:commit-name` (passing your worktree's path), as `docs(adr): …`; a renumbering commit takes the same type and scope. Done when the ADR is committed.
