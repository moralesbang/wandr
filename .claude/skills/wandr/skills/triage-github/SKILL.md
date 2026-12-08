---
name: triage-github
description: Picks the next issue to take from the GitHub backlog, plus one alternative, read-only. Use when asked what to work on next or which issue to take.
model: sonnet
effort: medium
context: fork
---

GitHub is the only source of truth: milestones, epics, sub-issue order, each issue's native status and its blocked-by links. Triage reads; it never changes an issue. Whatever needs fixing goes in the report's Pending section, for whoever acts on it.

1. **Pick.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/triage-github/scripts/triage.py pick
   ```

   The script walks the backlog in order and chooses; its docstring states the rules. On `fail: …`, report that line and stop. Done when the last line is `ok`.

2. **Judge** each issue on a `next:` or `alternative:` line that is not `none`. Read it with `gh issue view <n> --json title,body` and give it a verdict:
   - `ready`: the Description says what to build and where; every acceptance criterion is checkable, and those marked `Test:`, if any, say what the test proves; Out of scope bounds the slice.
   - `needs-definition`: anything short of that. Name each gap concretely ("AC3 names no test", "no Out of scope section"): the gaps are what gets defined when the issue is taken.

   When a verdict hangs on docs or ADRs the issue references, dispatch an `Explore` subagent with `model: haiku` to read them and return only what bears on the gap. Done when each picked issue has a verdict and every `needs-definition` names its gaps.

3. **Report** by filling `template.md` (in this skill's folder) with the script's lines and your verdicts. Done when your reply is the filled template and nothing else.
