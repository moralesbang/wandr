---
name: commit-name
description: Writes and makes a commit in Conventional Commits 1.0.0. Use for every non-merge commit, in every stage.
argument-hint: "worktree=<path> [issue=<n>] [task=<id>] [why=\"<one line>\"]"
---

The caller passes:

- `worktree`: the absolute path of the worktree whose staged changes to name and commit. Every git command runs there, with `git -C <worktree>`.

And may pass:

- `issue`: the issue the work belongs to.
- `task`: the plan's task or finding ID (`T2`, `F1`).
- `why`: the reason for the change, which the diff can't show.

1. **Read** what is staged with `git -C <worktree> diff --staged`, and `git -C <worktree> log --oneline -15` to match the repo's voice. Done when you can say in one line what the change does.

2. **Write** the message by filling `template.md` (in this skill's folder): its shape, its parts and its types. Done when every part the template keeps for this change is there, and only those.

3. **Check.** Run, with the whole message in the heredoc:

   ```bash
   python3 .claude/skills/wandr/skills/commit-name/scripts/commit.py check <<'EOF'
   <message>
   EOF
   ```

   Fix every `fail:` and rerun. Done when it ends on `ok`.

4. **Commit** the checked message as is, with no trailers: `git -C <worktree> commit -F -` with the message in a heredoc. Done when `git -C <worktree> log -1` shows it.
