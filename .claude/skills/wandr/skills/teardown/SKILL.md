---
name: teardown
description: Close a job after its pull request is merged, or abandon it (worktree, branches). Run as /wandr:teardown <n> --merged|--abandoned.
disable-model-invocation: true
argument-hint: "<issue-number> --merged|--abandoned"
---

Teardown is mechanical and irreversible: every check and every removal goes through the script, and you relay what it prints. It removes the job's worktree and branches; the job folder stays whole as the job's record. It is the last stage: it refuses while `inbox.md` has an `open` entry (`/wandr:inbox <n>` resolves them) and, for `--merged`, until the retro ran (`/wandr:retro <n>` writes `retro.md` in `done`). The job's layout is in `.claude/skills/wandr/reference/job.md`.

The script resolves the main checkout itself, so it runs from the main checkout or from the job's worktree (Ship's session). `$ARGUMENTS` is the issue number and one flag: `--merged` once the human merged the pull request, `--abandoned` for a job that dies without one. Missing either, ask for it.

1. **Check.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/teardown/scripts/teardown.py check <n> --merged|--abandoned
   ```

   Done when it ends on `ok`, holding its `will remove:` and `keep:` lines. On `refused:`, report the line and stop: nothing was removed. A refusal for open inbox entries or a missing retro names the command that clears it; never edit `inbox.md` or write `retro.md` yourself to get past it.

2. **Run.** Run the same command with `run` in place of `check`. Done when it ends on `ok`. On `refused:`, report the line and stop. On `failed:`, report the line and that running the same command again finishes the job: the script resumes where it stopped.

3. **Stop.** Report the `removed:` lines and the `kept:` line, and end the turn without running anything else: when this session ran in the job's worktree, its folder no longer exists.
