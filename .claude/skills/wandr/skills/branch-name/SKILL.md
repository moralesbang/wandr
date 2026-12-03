---
name: branch-name
description: Names a git branch from a GitHub issue. Use whenever a stage needs a new branch for an issue.
model: haiku
context: fork
---

The caller passes the issue number and creates the branch itself.

1. **Read** the issue with `gh issue view <number> --json number,title,labels,body`. Done when you hold its number, title and labels.

2. **Name** the branch by filling `template.md` (in this skill's folder). Done when you hold one name.

3. **Check.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/branch-name/scripts/branch.py check <number> <name>
   ```

   Fix every `fail:` (a shorter slug, most often) and rerun. Done when it ends on `ok`.

4. **Return** only the name, on one line. Done when your reply is the name and nothing else.
