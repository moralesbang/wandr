# Triage survey

What `/triage` looks at, and how it classifies what it finds. Run every section, in order, from the main checkout (`/Users/moralesbang/Projects/wandr`). Collect findings as you go; the report comes after section 4. This run only reads: nothing here changes a branch, an issue or the board.

Start with `git fetch origin --prune` so `origin/main` is current.

## 1. Half-done work

- `git status --porcelain` on the main checkout. Uncommitted changes on `main` are half-done work with no home yet.
- `git rev-list --left-right --count main...origin/main`. A local `main` behind origin needs a pull; say so in one line. Everything else in this run reads `origin/main`, never the local `main`.
- `git worktree list --porcelain`. Directory names do not match branch names, so read each worktree's `branch` (or `detached` + `HEAD`) line. For each one, outside the main checkout:
  - dirty: `git -C <path> status --porcelain`
  - ahead: `git rev-list --count origin/main..<sha>`
  - its PR: `gh pr list --head <branch> --state all --json number,state,title` (skip for detached HEAD)
- Every local branch not checked out in a worktree (`git for-each-ref refs/heads --format='%(refname:short)'`), with the same ahead and PR checks.
- Issues in **In Progress** on the board (from the board query in section 3).

A tree is **dirty** when it has tracked changes or untracked files other than local tool noise: `.DS_Store`, `.claude/launch.json`, `.claude/settings.local.json` and `.claude/worktrees/`. Anything else under `.claude/` (a skill, for one) is real work. List with `status --porcelain -uall` so untracked folders show their files. A branch's **issue** is the number in its name (`feat/<n>-…`).

Classify each worktree and branch as exactly one of:

| Class | Test |
| --- | --- |
| **open PR** | Its PR is open; it goes to section 2. |
| **half-done** | Dirty tree; or commits ahead, no PR, and its issue is open. |
| **orphaned** | Commits ahead, no PR, and its issue is closed or it names none. |
| **stale** | Clean, and its PR is merged or closed or it has 0 commits ahead of `origin/main`. Detached HEADs included. |

An In Progress issue is half-done; match it to its worktree or branch by issue number, and flag it if none exists.

Report half-done items one per line. Report orphaned and stale ones as one cleanup line each (count plus names), for the user to decide; they never outrank closing work.

**Done when** every worktree, every local branch and every In Progress issue has a class.

## 2. Open PRs

```bash
gh pr list --state open --json number,title,headRefName,isDraft,mergeable,reviewDecision,statusCheckRollup,closingIssuesReferences
```

For each PR, name its blocker: failing checks, conflicts, changes requested, waiting on review, or ready to merge.

**Done when** every open PR has one blocker and one next action.

## 3. Closing debt

### Board

Board IDs, stable:

- Project `PVT_kwHOAVBc_s4BsYJ_`; Status field `PVTSSF_lAHOAVBc_s4BsYJ_zhqmlW4`
- Options: Todo `f75ad846`, **In Progress `47fc9ee4`**, Ready `1082ac93`, Review `b131e620`, Backlog `8857c5f3`, **Done `98236657`**. A second option named Done (`76006623`) exists and is unused; treat any option named Done as Done.
- Move an item: `gh project item-edit --id <itemId> --project-id PVT_kwHOAVBc_s4BsYJ_ --field-id PVTSSF_lAHOAVBc_s4BsYJ_zhqmlW4 --single-select-option-id <optionId>`

The board query (raise `first` or paginate past 100 items):

```bash
gh api graphql -f query='{ user(login:"moralesbang"){ projectV2(number:1){ items(first:100){ nodes{ id
  fieldValueByName(name:"Status"){ ... on ProjectV2ItemFieldSingleSelectValue{ name } }
  content{ ... on Issue{ number title state body labels(first:10){ nodes{ name } } } } } } } } }'
```

Debt here:

- A closed issue whose Status is not Done, or an open issue in Done.
- A closed issue whose body still has unchecked deliverables (`- [ ]`).

### Epics

```bash
gh api graphql -f query='{ repository(owner:"moralesbang",name:"wandr"){ issues(first:30, labels:["epic"], states:[OPEN,CLOSED]){ nodes{
  number title state milestone{ title } subIssuesSummary{ total completed }
  subIssues(first:30){ nodes{ number title state body
    blockedBy(first:10){ nodes{ number state } }
    projectItems(first:1){ nodes{ id fieldValueByName(name:"Status"){ ... on ProjectV2ItemFieldSingleSelectValue{ name } } } } } } } } } }'
```

Debt here: an open epic whose sub-issues are all closed (`completed == total`, `total > 0`). Keep this result; section 4 uses it.

### Artifacts

The artifacts are what the agent-skills flow writes per job: `spec/SPEC-*.md`, `spec/capability-map.md`, any root `SPEC*.md`, `tasks/plan.md` and `tasks/todo.md`. Read them on `origin/main` (`git ls-tree -r --name-only origin/main -- spec tasks` and the root, then `git show origin/main:<path>`) and in every half-done or open-PR worktree. A spec's header carries its state and issue: `Status: <state> · Issue: [moralesbang/wandr#N](…)`.

An artifact is **stale** when any of these holds:

- Its `Status` disagrees with its issue: the issue is closed and the spec is not `implemented`, or the spec is `implemented` and the issue is open.
- `tasks/todo.md` or `tasks/plan.md` has unchecked tasks for a closed issue, or for work no worktree carries.
- The PR that closed its issue (`gh issue view <N> --json closedByPullRequestsReferences`) made a decision the spec does not record: read that PR's commit messages and changed contracts or routes against the spec's Decisions section.
- A closed issue that touched a route, contract or schema has no spec, and its PR left a decision unrecorded. Most small issues need no spec; flag only an unrecorded decision.

**Done when** every board item, every epic and every artifact has been checked, and each piece of debt is named with its fix.

## 4. Next job

The **current epic** is the first open epic by E-number (`E1`, `E2`, …). Today's partial progress elsewhere does not change it: an open E2 comes before a half-closed E4.

The **next issue** is the first open sub-issue of the current epic, in listed order, that is:

- in Todo, Ready or Backlog (not In Progress, which section 1 already holds), and
- unblocked: every `blockedBy` issue is closed, and every issue its body names as a prerequisite ("depends on #N", "after #N", "blocked by #N", "needs #N") is closed. `blockedBy` wins when both are set.

When every open sub-issue of the current epic is blocked, move to the next open epic and say why in the report.

**Done when** you can name the next issue and the rule that picked it, or show that none is pickable.

## Choosing the proposal

Propose exactly one job, in this order: half-done work → open PR → closing debt → the next issue. Within a tier, prefer what unblocks the most, then what is cheapest to close. Name the next issue under **Después** even when closing work comes first, so the user sees the queue.
