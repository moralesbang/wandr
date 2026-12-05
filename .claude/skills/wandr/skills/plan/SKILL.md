---
name: plan
description: Break the approved spec into tasks (plan.md, todo.md) and take it to approval. Run as /wandr:plan in the job's worktree.
disable-model-invocation: true
---

Plan breaks the spec's decisions into small, verifiable tasks in dependency order. It takes the spec as correct and complete: the spec is never reopened, improved or sent back, and no code is written. `Closes:` is intent; whether an AC is met is Verify's call. The job's layout, the status line, the stage conventions and the inbox format are in `.claude/skills/wandr/reference/job.md`.

Run from the job's worktree.

1. **Locate.** Run `python3 .claude/skills/wandr/scripts/job.py`. Done when it ends on `ok`: you hold the job folder and the issue number. On `refused:`, report the line and stop. When `spec.md`'s status isn't `ready`, refuse in one line, write nothing and stop.

2. **Route.** With no `plan.md` in the job folder, go to step 3. Otherwise resume from its status:

   | Status | Go to |
   | --- | --- |
   | `drafting` | 3, keeping what the draft has |
   | `needs-approval` | 7 when the human's message approves; otherwise apply the requested changes to the plan (order, splits, never the spec), then 5 |
   | `ready` | report the status and `/wandr:build`, and stop |

3. **Explore.** Set the status line to `drafting`, creating `plan.md` with only that line if it doesn't exist. Dispatch an `Explore` subagent with `model: sonnet`, `spec.md` and this brief: return

   - **Touch points**: the modules and files each decision lands in;
   - **Seams**: the existing test seams the spec's Testing decisions name, and where they live;
   - **Prefactors**: behavior-preserving refactors that make the change easy before making the easy change (extract what the feature reuses, introduce the seam a test needs).

   Done when you hold all three.

4. **Draft.** Fill `template.md` (in this skill's folder) into `plan.md`. Order the tasks: prefactors and spikes first, then dependencies satisfied, then riskiest first; every task leaves the system green. Resolve each gap in the spec by its kind:

   | Gap | What you do |
   | --- | --- |
   | A *how* (technical, structure, sequencing) | Decide it as a Plan decision (P1…), with its trade-off; mark **ADR candidate** when it passes the bar |
   | Can't be known without trying | A time-boxed spike as the first task, with the default taken if it doesn't conclude |
   | A *what* (product, behavior) | The most conservative reading that satisfies the ACs, as an Assumption linked to a new inbox entry |

   Anything that contradicts the spec is a `contradiction` entry in the inbox, and the plan goes on. Done when every task has `Closes` (or `Done when`), `Blocked by`, `Proof` and `Files likely touched`.

5. **Todo.** Run `python3 .claude/skills/wandr/skills/plan/scripts/plan.py todo <job-folder>`. Done when it ends on `ok`. On `refused:` (Build already ticked a box), report it and stop.

6. **Self-check.** Run `python3 .claude/skills/wandr/skills/plan/scripts/plan.py check <job-folder>` and fix every `fail:` until it ends on `ok`; rerun step 5 when task titles changed. Then judge what the script can't:

   - every task fits in one fresh context window;
   - migrations, shared state and shared contracts run in sequence (the contract first);
   - no AC restated, no line numbers or function bodies.

   Set the status to `needs-approval` and show the human, in this order: Assumptions, Plan decisions, the inbox entries Plan appended ("2 entries sent to the inbox"), ADR candidates, and the `parallel:` pairs. End the turn. Done when the script ends on `ok` and all three hold.

7. **Approve.** Only an explicit approval in chat ("aprobado") counts. Write each ADR candidate the human didn't exclude with the `wandr:adr` skill in the worktree; it commits each one. Then, last, set the status to `ready`. From here `plan.md` is read-only: `todo.md` is the only thing that moves. Done when every approved candidate is committed and the status is `ready`.

8. **Stop.** Name `/wandr:build`. A direct invocation ends the turn; under `/wandr:run`, return to the runner in this session.
