---
name: start
description: Set up a job for a Feature issue (job folder, branch, worktree). Run as /wandr:start <n>.
disable-model-invocation: true
argument-hint: "<issue-number>"
---

Start is mechanical: the script does the work, and you relay what it prints. It never judges the issue; that is Spec's gate. The job's layout is in `.claude/skills/wandr/reference/job.md`.

Run every command from the main checkout. `$ARGUMENTS` is the issue number; with none, ask for it.

1. **Check.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/start/scripts/start.py check <n>
   ```

   - `refused: …` → report that line and stop. Nothing was created.
   - `exists: <path>` → the job is already set up: report its `job.json` (branch and worktree) and the next step below, and stop.
   - ends on `ok` → go on. Done when the last line is `ok`.

2. **Name** the branch with the `wandr:branch-name` skill, passing the issue number. Done when you hold one name of the form `<type>/<n>-<slug>`.

3. **Create.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/start/scripts/start.py create <n> <branch>
   ```

   Done when it prints the `job`, `branch` and `worktree` lines and ends on `ok`. On `refused:` or `failed:`, report the line and stop: the script already removed anything it created.

4. **Stop.** Report the three paths and name `/wandr:spec`. A direct invocation ends the turn; under `/wandr:run`, return to the runner in this session so it can use the new worktree.
