---
name: commit-name
description: Writes a commit message in Conventional Commits 1.0.0. Use for every non-merge commit, in every stage.
argument-hint: "[issue=<n>] [task=<id>] [why=\"<one line>\"]"
model: haiku
context: fork
---

The caller may pass:

- `issue`: the issue the work belongs to.
- `task`: the plan's task or finding ID (`T2`, `F1`).
- `why`: the reason for the change, which the diff can't show.

1. **Read** what is staged with `git diff --staged`, and `git log --oneline -15` to match the repo's voice. Done when you can say in one line what the change does.

2. **Write** the message by filling `template.md` (in this skill's folder): its shape, its parts and its types. Done when every part the template keeps for this change is there, and only those.

3. **Check.** Run, with the whole message in the heredoc:

   ```bash
   python3 .claude/skills/wandr/skills/commit-name/scripts/commit.py check <<'EOF'
   <message>
   EOF
   ```

   Fix every `fail:` and rerun. Done when it ends on `ok`.

4. **Return** only the message; the caller commits it and appends its own trailers. Done when your reply is the message and nothing else.
