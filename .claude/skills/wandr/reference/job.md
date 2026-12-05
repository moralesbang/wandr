# The job

Shared reference for every `wandr` stage: where a job lives, how its files are shaped, and the conventions each stage keeps.

## Job folder

`.jobs/<n>-<slug>/` in the main checkout, where `<n>` is the issue number and `<slug>` is the part of the branch name after `<n>-`. The job's worktree, `.claude/worktrees/<n>-<slug>/`, reaches it through its `.jobs` symlink, so both paths name the same files. There is one job folder per issue, never a copy.

From a job's worktree, `python3 .claude/skills/wandr/scripts/job.py` prints the folder of the job whose `branch` is the current branch.

| File | Written by |
| --- | --- |
| `job.json` | Start; Ship adds `pr`, Teardown adds `closed` and `outcome` |
| `spec.md` | Spec |
| `plan.md`, `todo.md` | Plan; Build ticks `todo.md` |
| `verification-report.md` | Verify |
| `inbox.md` | Any stage |

## `job.json`

```json
{ "issue": 42, "title": "…", "slug": "lock-account-after-failed-sign-ins", "branch": "feat/42-lock-account-after-failed-sign-ins", "worktree": "/abs/path/.claude/worktrees/42-lock-account-after-failed-sign-ins", "base": "main" }
```

It says where the job is and what it is about, never a stage's state: that lives in each stage's artifact. Ship adds `"pr": 57`; Teardown adds `"closed": "2026-12-10"` and `"outcome": "merged"` (or `"abandoned"`), and a job with `closed` is in the past.

## Status line

The first line of `spec.md`, `plan.md` and `verification-report.md` is its status, which tells the human what to do next. `todo.md` gets one only when Build starts; Plan writes it without one.

```markdown
Status: needs-approval · Issue: [moralesbang/wandr#42](https://github.com/moralesbang/wandr/issues/42)
```

Write the status before the work it announces, so a cut turn still shows where the stage stopped.

## Stage conventions

- **Refuse** an input the stage's contract doesn't accept: one line on what is wrong, and nothing written.
- **Re-enter** from the artifact's status when the artifact already exists, as the stage's table says.
- **Return** after one stage and name the next command. A direct stage invocation ends its turn there; `/wandr:run` reads the resulting artifact and continues in its current session until a human gate or external wait. After `/clear`, it reconstructs the route from these same files.

## Inbox

`inbox.md` collects what needs the human outside the flow. Append entries, numbered from 1; the human alone changes their status.

```markdown
### 1 · contradiction · open
- From: #42 / plan
- What: AC3 says "lock the account" but D2 only rate-limits the endpoint.
- Meanwhile: A1, rate-limit per email.
```

- **Type**: `contradiction` (clashes with the spec), `weak-spot` (left weak), `follow-up` (new work).
- **Status**: `open`, `promoted → #M`, `discarded`.
- **Meanwhile**: what the stage did instead, when it went on.
