---
name: build
description: Build the approved plan test-first, or apply Verify's findings once. Run as /wandr:build in the job's worktree.
disable-model-invocation: true
---

Build turns the plan into commits on the job's branch, one task at a time, test first. You are the **orchestrator**: you dispatch a fresh `wandr:task` agent per task, integrate its branch, tick `todo.md`, and write the inbox; the code is always a subagent's. `plan.md` is read-only and `todo.md` is the only thing that moves. Build writes no report: Verify judges the work against the spec and the issue. The job's layout, the status line, the stage conventions and the inbox format are in `.claude/skills/wandr/reference/job.md`; the briefs you send are in `template.md` (in this skill's folder). Dispatch every subagent with `model: sonnet`: a teammate may not take the model from the agent's definition.

Run from the job's worktree. `build.py` below is `python3 .claude/skills/wandr/skills/build/scripts/build.py`. `test_evidence.py` is `python3 .claude/skills/wandr/scripts/test_evidence.py`; see [local automated checks](../../reference/test-evidence.md).

The human's message is what they write in chat, or the text that follows `/wandr:build` in the prompt. A headless run (`claude -p`) is a fresh session for every answer, so a decision on a `needs-you` arrives there, with nobody to ask.

1. **Locate.** Run `python3 .claude/skills/wandr/scripts/job.py`. Done when it ends on `ok`: you hold the job folder and the issue number. On `refused:`, report the line and stop.

2. **Route.** Run `build.py route <job-folder>`. A `verification-report.md` in `fixes-needed` wins over the plan: the plan was already built.

   | It prints | Go to |
   | --- | --- |
   | `path: plan` | 3, then 4, 5 and 6 |
   | `path: oneshot` | 3, then 4 and 7 |
   | `done: <command>` | run `test_evidence.py ensure` before reporting `ready` and naming `<command>`; stop on failure |
   | `refused: …` | report the line; stop, having written nothing |

3. **Begin.** Run `build.py begin <job-folder>`. It sets the status to `building` and, on the one-shot path, appends the report's findings to `todo.md` as F-lines. When the status was `needs-you`, the human's message holds their decision: carry it into the brief of the task that stopped. Done when it ends on `ok`. With `teams: off`, tell the human the waves run without communication between tasks.

4. **Recover.** Run `build.py worktree list <job-folder>`. Each `task:` line is a task cut by an earlier turn: when it is `ahead` with `tip merged` and its checks pass in its worktree, integrate it as in step 6; otherwise run `build.py worktree remove <job-folder> <id>` and the task starts again. Done when the list prints only `ok`.

5. **Wave** (plan path). Run `build.py next <job-folder>`. On `done`, go to 8. On `wave: T3 T4 …` (up to 3 tasks the plan lets run together), for each task run `build.py worktree add <job-folder> <id>` and dispatch a `wandr:task` agent named after the task (`T3`) with the **Task brief**. With agent teams off, dispatch the same agents without a name. Done when every agent of the wave has sent its report.

6. **Integrate.** One task at a time, in the wave's order, in the job's worktree:

   - `git merge --no-ff <task-branch>` with git's default message, then the task's focused checks: tests for the changed seam and the affected workspace's typecheck/lint when applicable. A conflict comes from a side file (lockfile, barrel, generated route): resolve it and run the affected tests of both tasks. Green, go on; red, treat the task as stuck. Either way append a `weak-spot` to the inbox: the conflict shows a gap in the plan.
   - Append the report's inbox entries, run `build.py tick <job-folder> <id>`, then `build.py worktree remove <job-folder> <id>`.
   - A task that reports `stuck`: remove its worktree, let its siblings integrate, then run `build.py status <job-folder> needs-you`, show the human what it tried, its ranked hypotheses and what it needs, end your reply with the decision you need from them as one question, and end the turn.

   Done when every task of the wave is ticked; then go back to 5.

7. **Fix** (one-shot path). Run `build.py next <job-folder>`. On `next: F1`, dispatch one `wandr:task` agent, without a name, with the **Fix brief** for that finding; it works in the job's worktree. Append its inbox entries and run `build.py tick <job-folder> F1`. A `stuck` report stops as in step 6. Done when `next` prints `done`; go to 8.

8. **Review.** Run `build.py base <job-folder>`: the merge base with `origin/main` on the plan path, the commit before the first fix on the one-shot path. Dispatch a general-purpose subagent, without a name, with the **Review brief** over `<base>...HEAD`. Append its inbox entries. Do focused checks for each refactor; reserve the full suite for the final integrated commit.

9. **Full suite.** With dependencies, browsers and local services ready, run `test_evidence.py ensure` once on the clean final integrated HEAD. `evidence: reused` is enough; a miss runs the whole suite. On a code failure, dispatch a `wandr:task` agent with the **Fix brief**, review its diff and run `ensure` on the resulting commit; a `stuck` report stops as in step 6. On setup, worktree or evidence errors, resolve the blocker or stop in `needs-you`; never treat those errors as green or as product bug findings.

10. **Ready.** Last, run `build.py status <job-folder> ready`. Done when it ends on `ok`.

11. **Stop.** Report what landed (tasks or findings ticked, refactors, inbox entries appended) and end the turn naming the next step: `/wandr:verify` after the plan path, `/wandr:ship` after the one-shot path.
