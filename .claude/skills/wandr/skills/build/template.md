<!--
The briefs Build sends. Fill the one the step names and send everything below its heading as the prompt.
Paths are absolute: a subagent starts in the orchestrator's directory, never in a task's worktree.
The slice (task or finding) is pasted verbatim from plan.md or verification-report.md, never summarized.
-->

## Task brief

<!-- Step 5. To a `wandr:task` teammate named after the task (T3). -->

You build task <T3> of issue #<n>.

- Working directory: `<abs path of the task worktree>`, on branch `<job-branch>--<T3>`.
- Job branch: `<job-branch>`; merge its tip before reporting.
- Spec (read only): `<abs job folder>/spec.md`
- Teammates: <T4 (`<files>`), T5 (`<files>`) | none: agent teams are off>
- Decision from the human: <only when re-dispatching a task that stopped; otherwise delete this line>

### Your task

<the task's section of plan.md, from its `### T…` heading to the next>

## Fix brief

<!-- Steps 7 and 9. To a `wandr:task` subagent, without a name: it works alone in the job's worktree. -->

You fix <F1 | the failing full suite> of issue #<n>.

- Working directory: `<abs path of the job's worktree>`, on branch `<job-branch>`. No task branch: skip the merge step.
- Spec (read only): `<abs job folder>/spec.md`
- Decision from the human: <only after needs-you; otherwise delete this line>

First a test that reproduces it, red for the right reason (for a suite failure, only when no test reproduces it yet); then the fix; then one commit, with `task` <F1 | omitted>.

### What to fix

<the finding's section of verification-report.md, from its `### F…` heading to the next | the failing command and its output>

## Review brief

<!-- Step 8. To a general-purpose subagent, without a name, that never saw the build. -->

You review and simplify the work of issue #<n>, in `<abs path of the job's worktree>`, over the diff `<base>...HEAD`.

Review only the **Standards** axis of `.claude/skills/pocock-review/SKILL.md`, yourself: its step 3 (standards sources and the smell baseline) and its Standards sub-agent brief. The Spec axis belongs to Verify.

Apply each behavior-preserving change (simplify, rename, remove duplication) with the existing tests untouched, the affected seam's tests and applicable workspace typecheck/lint green after each change, and one `refactor:` commit each through the `wandr:commit-name` skill, passing the job's worktree path. The orchestrator runs the full suite on the final commit. A change that needs a test to change is a redesign or a behavior change: report it as an inbox entry (`follow-up` or `weak-spot`, format in `.claude/skills/wandr/reference/job.md`, `From: #<n> / build review`).

Report as your final message:

```markdown
applied: <one line per refactor commit: sha subject>
checks: <exact focused commands and results>

<inbox entries, if any>
```
