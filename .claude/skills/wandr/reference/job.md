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
| `inbox.md` | Any stage; Inbox resolves its entries |
| `retro.md` | Retro |
| `inbox-report.md` | Inbox: the summary the human gets when the job closes |

## `job.json`

```json
{ "issue": 42, "title": "…", "slug": "lock-account-after-failed-sign-ins", "branch": "feat/42-lock-account-after-failed-sign-ins", "worktree": "/abs/path/.claude/worktrees/42-lock-account-after-failed-sign-ins", "base": "main" }
```

It says where the job is and what it is about, never a stage's state: that lives in each stage's artifact. Ship adds `"pr": 57`; Teardown adds `"closed": "2026-12-10"` and `"outcome": "merged"` (or `"abandoned"`), and a job with `closed` is in the past.

## Status line

The first line of `spec.md`, `plan.md`, `verification-report.md`, `retro.md` and `inbox-report.md` is its status, which tells the human what to do next. `todo.md` gets one only when Build starts; Plan writes it without one.

```markdown
Status: needs-approval · Issue: [moralesbang/wandr#42](https://github.com/moralesbang/wandr/issues/42)
```

Write the status before the work it announces, so a cut turn still shows where the stage stopped.

## Stage conventions

- **Refuse** an input the stage's contract doesn't accept: one line on what is wrong, and nothing written.
- **Re-enter** from the artifact's status when the artifact already exists, as the stage's table says.
- **Stop** at the end of the turn, naming the next command. One stage per turn.

## Inbox

`inbox.md` collects what is found outside the flow. Append entries, numbered from 1. Only `/wandr:inbox` changes their status, after the merge: every `open` entry ends `discarded` or `promoted → #M`, with a `Resolution:` line, and teardown refuses while one is `open`.

```markdown
### 1 · contradiction · open
- From: #42 / plan
- What: AC3 says "lock the account" but D2 only rate-limits the endpoint.
- Meanwhile: A1, rate-limit per email.
```

- **Type**: `contradiction` (clashes with the spec), `weak-spot` (left weak), `follow-up` (new work).
- **Status**: `open`, `promoted → #M`, `discarded`.
- **Meanwhile**: what the stage did instead, when it went on.
- **Resolution**: added by Inbox: why it was discarded, the open issue it duplicates (`duplicate of #M`), or where its new issue landed (`#M in Todo`).

Retro adds its candidates as entries `From: #<n> / retro`. Inbox resolves every open entry the same way:

| The entry | Ends as |
| --- | --- |
| already resolved on the merged branch, or obsolete | `discarded` |
| covered by an open issue | `discarded`, `duplicate of #M`, with a comment on #M |
| a `contradiction` or `weak-spot` | `promoted → #M`, a new issue in Todo |
| a `follow-up` | `promoted → #M`, a new issue in Backlog |
