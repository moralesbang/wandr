---
name: teardown
description: Close a job after its pull request is merged, or abandon it (worktree, branches, job folder). Run as /wandr:teardown <n> --merged|--abandoned.
disable-model-invocation: true
argument-hint: "<issue-number> --merged|--abandoned"
---

Teardown is mechanical and irreversible: every check and every removal goes through the script, and you relay what it prints. The job's layout is in `.claude/skills/wandr/reference/job.md`.

The script resolves the main checkout itself, so it runs from the main checkout or from the job's worktree (Ship's session). `$ARGUMENTS` is the issue number and one flag: `--merged` once the human merged the pull request, `--abandoned` for a job that dies without one. Missing either, ask for it.

1. **Check.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/teardown/scripts/teardown.py check <n> --merged|--abandoned
   ```

   Done when it ends on `ok`, holding its `will remove:` and `keep:` lines. On `refused:`, report the line and stop: nothing was removed. Open inbox entries are the human's to triage first.

2. **Retro** (`--merged` only). `/retro` reads the job folder this deletes. Show the `will remove:` lines and ask with `AskUserQuestion` whether the human already ran `/retro`. Anything but a yes: stop, naming `/retro` and then this command again. `--abandoned` skips this step: the flag is already the human's decision. Done when the human said yes.

3. **Run.** Run the same command with `run` in place of `check`. Done when it ends on `ok`. On `refused:`, report the line and stop. On `failed:`, report the line and that running the same command again finishes the job: the script resumes where it stopped.

4. **Stop.** Report the `removed:` lines and the `kept:` line, and end the turn without running anything else: when this session ran in the job's worktree, its folder no longer exists.
