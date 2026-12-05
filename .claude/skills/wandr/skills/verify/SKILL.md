---
name: verify
description: Judge the built work against the issue and the spec, and write the verification report. Run as /wandr:verify in the job's worktree.
disable-model-invocation: true
---

Verify is the gate between Build and Ship: it judges the finished work against the issue and the spec, never against the plan. You are the **orchestrator**: a fresh `wandr:verifier` agent, with no edit tools, that never saw the build, judges; you write its report and the inbox. Verify never writes code, runs no tests and does no manual QA. It runs once per job: after Build's one-shot path, the work goes straight to Ship. The job's layout, the status line, the stage conventions and the inbox format are in `.claude/skills/wandr/reference/job.md`; the report's shape and the brief you send are in `template.md` (in this skill's folder).

Run from the job's worktree. `verify.py` below is `python3 .claude/skills/wandr/skills/verify/scripts/verify.py`.

1. **Locate.** Run `python3 .claude/skills/wandr/scripts/job.py`. Done when it ends on `ok`: you hold the job folder and the issue number. On `refused:`, report the line and stop.

2. **Route.** Run `verify.py route <job-folder>`.

   | It prints | Go to |
   | --- | --- |
   | `go` | 3 (a report in `verifying` starts again) |
   | `done: <command>` | report the status and name `<command>`; stop |
   | `refused: …` | report the line; stop, having written nothing |

3. **Begin.** Run `verify.py begin <job-folder>`. It writes `verification-report.md` with only its status line, `verifying`, and prints the `range:` to judge: from the merge base with `origin/<base>` to `HEAD`. Done when it ends on `ok`.

4. **Verify.** Read the issue with `gh issue view <n> --json title,body`. Dispatch one `wandr:verifier` agent, without a name, with the **Verifier brief**. Done when it returns its report. When it comes back partial (it reached its turn limit), tell it to go on with `SendMessage`.

5. **Write.** Put the verifier's report, from `## Verdicts` up to (not including) its `## Inbox`, below the status line of `verification-report.md`, unchanged. Run `verify.py check <job-folder>`. On `fail:`, send the lines to the verifier with `SendMessage`, put its corrected report in place and run `check` again; never change a verdict yourself. Done when `check` ends on `ok`.

6. **Inbox.** Append the verifier's inbox entries to `inbox.md`, numbered after its last entry (create it when missing). Done when every entry is appended.

7. **Close.** Last, run `verify.py close <job-folder>`. It checks the report again and sets the status the findings decide: `fixes-needed` when there is any, `passed` otherwise. Done when it ends on `ok`.

8. **Stop.** Report the verdicts (how many met, the findings by item) and the inbox entries appended, and name `/wandr:build` on `fixes-needed` (the one-shot path), `/wandr:ship` on `passed`. A direct invocation ends the turn; under `/wandr:run`, return to the runner in this session.
