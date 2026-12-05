---
name: run
description: Advance a Wandr Feature job in the current Claude Code session, resuming from artifacts after /clear. Run as /wandr:run [issue].
disable-model-invocation: true
argument-hint: "[issue-number]"
---

Drive one job in this conversation. Keep the stage work in this session; Build and Verify still dispatch their independent agents under their own contracts. The job artifacts, not the conversation, determine where to resume after `/clear`. Read `.claude/skills/wandr/reference/job.md` for the shared contract.

1. **Locate.** Resolve this skill's plugin directory and run its `scripts/flow.py next [issue]` by absolute path, using the issue number in `$ARGUMENTS` when supplied. This also works when the current worktree has an older plugin copy. With no number, the script selects the job on the current branch or the only open job. On an ambiguous job, ask for its number. Done when it prints `issue`, the next stage or gate, and `cwd`.

2. **Run the stage.** For `stage: <name>`, read `skills/<name>/SKILL.md` from this skill's plugin directory and execute its process here, in full. Read and execute a support skill's `SKILL.md` inline when that stage calls it. Use the printed `cwd` as the stage's worktree: run shell commands there and resolve file paths against it. For Start, use the main checkout. A stage's final “Stop” returns control to this runner; it ends the conversation only when the stage reached a human gate or external wait. Done when the stage's artifact or PR shows its documented outcome.

3. **Route again.** Run the same absolute `flow.py next <issue>` after every completed stage. Continue with step 2 for the next stage. For a gate, read the artifact or PR that owns it and present the precise decision. When the user answers or approves in this conversation, execute that stage's re-entry path and route again. A plain `/wandr:run` after `/clear` reads the same artifact and asks for any approval still missing; it never infers approval from an erased conversation. Done when the next route is a human gate, external wait, or closed job.

4. **Wait and resume.** A draft PR with pending CI is an external wait: report its PR and stop until CI changes. When `/wandr:run` is invoked again on a ready PR, run Ship once to process new review comments, then route again. If a stage returns with the same route and no changed artifact or PR, inspect its stated blocker and stop with that blocker instead of repeating it. After merge, follow the existing `/retro` and `/wandr:teardown` human steps. Done when the user knows what will wake the job.
