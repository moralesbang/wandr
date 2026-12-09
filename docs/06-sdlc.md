# Wandr — Software Development Life Cycle

**Status:** Draft
**Date:** December 3, 2026
**Related:** [`05-architecture.md`](./05-architecture.md) · [`knowledge/`](../knowledge/README.md)

How a Feature issue becomes a merged pull request in Wandr. Six stages, each a skill of the local `wandr` plugin for Claude Code, built to be fast with few human touchpoints:

- **A fresh session per stage.** Files on disk are the handoff, never a conversation.
- **Three human gates**: the spec, the plan and the pull request. Everything in between runs on its own unless an agent stops in `needs-you`.
- **Independent judgment.** A fresh agent that never saw the build checks the work against the issue and the spec, never against the plan.

Throughout the stages, "the human" is you: the developer who runs the flow and owns the merge.

## How to use
One job is one Feature issue. Each stage runs in a **new session**: the artifacts in the [job folder](#job-folder) are the handoff, and no stage needs another stage's conversation. Ship's session is the exception that stays alive: it watches the pull request. After the merge, retro, inbox and teardown each run in a new session from the main checkout.

```mermaid
flowchart TB
    subgraph Pipeline["🧩 wandr plugin · a new session per stage"]
        direction LR
        Start["/wandr:start #lt;n#gt;"]
        Spec["/wandr:spec"]
        Plan["/wandr:plan"]
        Build["/wandr:build"]
        Verify["/wandr:verify"]
        Ship["/wandr:ship"]

        Start --> Spec
        Spec -->|"✅ you approve"| Plan
        Plan -->|"✅ you approve"| Build
        Build -->|"ready"| Verify
        Verify -->|"fixes-needed"| Build
        Build -->|"fixes applied"| Ship
        Verify -->|"passed"| Ship
    end

    subgraph Human["👤 You"]
        direction LR
        Review(["Review the PR"])
        Merge(["Merge"])
        Review --> Merge
    end

    subgraph PostShip["🧹 Post-ship · runs on its own after the merge"]
        direction LR
        Retro["/wandr:retro #lt;n#gt;"]
        Inbox["/wandr:inbox #lt;n#gt;"]
        Teardown["/wandr:teardown #lt;n#gt; --merged"]
        Retro --> Inbox
        Inbox --> Teardown
    end

    Pipeline -->|"PR ready for review"| Human
    Human -->|"merged"| PostShip

    classDef start fill:#f1f5f9,stroke:#475569,stroke-width:2px,color:#0f172a
    classDef spec fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#4c1d95
    classDef plan fill:#cffafe,stroke:#0891b2,stroke-width:2px,color:#164e63
    classDef build fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a
    classDef verify fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f
    classDef ship fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d
    classDef human fill:#fce7f3,stroke:#db2777,stroke-width:2px,color:#831843
    classDef post fill:#f1f5f9,stroke:#64748b,stroke-width:2px,stroke-dasharray:5 5,color:#334155
    class Start start
    class Spec spec
    class Plan plan
    class Build build
    class Verify verify
    class Ship ship
    class Review,Merge human
    class Retro,Inbox,Teardown post

    style Pipeline fill:#f8fafc,stroke:#94a3b8,stroke-width:1px,color:#0f172a
    style Human fill:#fdf2f8,stroke:#f9a8d4,stroke-width:1px,color:#831843
    style PostShip fill:#f8fafc,stroke:#cbd5e1,stroke-width:1px,stroke-dasharray:4 4,color:#334155

    linkStyle 0 stroke:#475569,stroke-width:2px
    linkStyle 1 stroke:#7c3aed,stroke-width:2px
    linkStyle 2 stroke:#0891b2,stroke-width:2px
    linkStyle 3 stroke:#2563eb,stroke-width:2px
    linkStyle 4 stroke:#dc2626,stroke-width:2px
    linkStyle 5 stroke:#d97706,stroke-width:2px,stroke-dasharray:5 5
    linkStyle 6 stroke:#16a34a,stroke-width:2px
    linkStyle 7 stroke:#db2777,stroke-width:2px
    linkStyle 8 stroke:#64748b,stroke-width:2px
    linkStyle 9 stroke:#64748b,stroke-width:2px
    linkStyle 10 stroke:#16a34a,stroke-width:2px
    linkStyle 11 stroke:#db2777,stroke-width:2px
```

**Where to look.** The first line of each artifact is its status, and it says what you need to do next. Two exceptions: Ship writes no artifact, so its status is the pull request on GitHub; and after Build's one-shot path, `todo.md` in `ready` (→ `/wandr:ship`) wins over the report's `fixes-needed`.

| Stage | Artifact | Statuses that wait on you |
| --- | --- | --- |
| Spec | `spec.md` | `insufficient-issue`, `needs-split`, `needs-answers`, `needs-approval` |
| Plan | `plan.md` | `needs-approval` |
| Build | `todo.md` | `needs-you` |
| Verify | `verification-report.md` | None: `fixes-needed` → `/wandr:build`, `passed` → `/wandr:ship` |
| Ship | the pull request | `needs-you`, `ready-for-review` |
| Retro | `retro.md` | None: `done` → `/wandr:inbox` |
| Inbox | `inbox-report.md` | None: `done` → `/wandr:teardown`; the report is your summary |

Any other status means the agent is working, or names the next command.

**Where you step in.**

1. Answer and approve the spec.
2. Approve the plan.
3. Decide whenever Build or Ship stops in `needs-you`.
4. Review the pull request: read it, try the main flow, leave technical comments for Ship. What you'd rather take on later becomes an issue you file.
5. Merge.
6. Read the closing summary. After the merge, retro, inbox and teardown run on their own (by hand: `/wandr:retro <n>`, `/wandr:inbox <n>`, `/wandr:teardown <n> --merged`), and you get one message with the issues the inbox filed.

## Rules across stages
Commitments every stage honors.

- **One job folder.** Every stage reads and writes the same [job folder](#job-folder), `.jobs/<n>-<slug>/`, through the `.jobs` symlink in the job's worktree. There is only one.
- **The job folder doesn't survive the job.** It isn't pushed, so the spec, the plan and the reports never leave the machine; [teardown](#teardown) leaves the folder as a local record. What has to outlive it is an [ADR](#adrs), written and committed when the spec or the plan is approved, and the pull request.
- **Only Start creates branches and worktrees.** Build's task worktrees are the exception, and they live and die inside Build. They have no `.jobs` link: only Build's orchestrator writes the job folder.
- **One stage per turn.** Each stage ends its turn naming the next command. Two stages never run in the same turn.
- **Every commit that is not a merge goes through `commit-name`**, and follows [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/). Merge commits keep git's default message.
- **Any stage may write to the [inbox](#inbox).** It never blocks a stage, and a job isn't closed while its inbox has `open` entries: after the merge, [inbox](#inbox-1) resolves every one.
- **Verify judges, never fixes. Ship never merges.** The merge is always the human's.

## Stages
The stages of the life cycle, in the order they run, each one a skill of the `wandr` local plugin.

The mental model is function composition: each stage is a function applied to the result of the one before it. Ship, for example, takes the work Verify judged, and Verify takes the work Build left `ready`. The whole life cycle is their composition:

```math
F = f \circ g \circ h \circ i \circ j \circ k
```

| Function | Stage |
| --- | --- |
| $k$ | 00 – Start |
| $j$ | 01 – Spec |
| $i$ | 02 – Plan |
| $h$ | 03 – Build |
| $g$ | 04 – Verify |
| $f$ | 05 – Ship |

The one break in the chain is Verify's single loop back to Build (see [04 – Verify](#04--verify)). There is no separate review stage: reviewing and simplifying the code is the last step of Build, so Verify judges the code that will actually ship.

### 00 – Start
Set up a job before any work on it. It is mechanical: it doesn't judge the issue, that's Spec's gate. It is the `wandr:start` skill of the local plugin, run as `/wandr:start <n>`.

#### Contract

- **Input**: an issue number `#N`. The issue must exist, be open and be a Feature: it has the `enhancement` label or a `[API|Web|UX|Test|Release]` title prefix, and no `epic` label. Anything else: Start refuses, reports it and creates nothing. When the job already exists, Start reports it and changes nothing.
- **Output**: the [job folder](#job-folder) with its [`job.json`](#jobjson), a branch and its worktree in `.claude/worktrees/<n>-<slug>/`.

#### Process

A Python script in the skill folder does the work, so every job is set up the same way. If it fails halfway, it removes what it created.

1. **Check** the issue: it exists, it's open, it's a Feature, and it has no job yet.
2. **Name** the branch with the `branch-name` skill. The job's `<slug>` is the part of the branch name after `<n>-`.
3. **Create** `.jobs/<n>-<slug>/` in the main checkout.
4. **Branch** from `origin/main` and create the branch's worktree.
5. **Link** `.jobs` inside the worktree as a symlink to the main checkout's `.jobs`, so there is one job folder, never a copy. Relative paths work the same from both places.
6. **Write** `job.json`.
7. **Stop.** Name the next step, `/wandr:spec` in a new session opened in the worktree, and end the turn.

### 01 – Spec
*Measure twice, cut once.* The issue states the intent and the acceptance criteria. Spec measures twice: it explores the repo to understand the current state of the codebase[2], then writes a structured spec before any code: what we build, how we decided to build it, and how we know it's done[1]. It is the `wandr:spec` skill of the local plugin.

#### Contract

- **Input**: a job created by [`/wandr:start`](#00--start): its `job.json` points to exactly one Feature issue `#N`. No epics, no loose ideas.
- **Output**: `spec.md` in the job folder.

#### Two sources of truth

| Artifact | Owns |
| --- | --- |
| Issue | The *what* and *why*: intent, acceptance criteria, out of scope |
| Spec | The *how it was decided*: decisions, assumptions, edge cases, test seams |

- The spec cites the issue's ACs by number (AC1, AC2…) and never restates them. No user stories: the issue's ACs already play that role.
- The spec may add ACs only when the human approves them in chat. They continue the issue's numbering and are marked "added by spec". The issue is never edited.

#### Process

1. **Explore.** A Sonnet subagent reads the code, `docs/`, `knowledge/standards/` and `docs/adr/`, so only *decisions* reach the human, never facts the repo already answers. Use the vocabulary of `docs/` and respect the ADRs in the area. The exploration leaves no evidence section in the spec.
2. **Gate the issue.** Stop with a status, without writing the rest of the spec, when:
   - the issue has no checkable ACs or its intent is ambiguous → `insufficient-issue`, with one line on what's missing and no proposed fix;
   - the issue bundles capabilities that are testable on their own → `needs-split`, with the proposed split and a short to-do for the human (create the sub-issues, run `/wandr:teardown <n> --abandoned` on this job, run `/wandr:start` on each sub-issue). The human does the split; spec never deletes anything.
3. **Draft.** Fill the template. Choose reasonable defaults and record them in Assumptions instead of asking about each one. Mark inline `[NEEDS CLARIFICATION]`[3] only where scope, security, privacy or UX hinge on the answer.
4. **Clarify.** Resolve the markers with the human in rounds of up to four questions, each with a recommended answer. In a headless run (`claude -p`) nobody can answer: the spec ends the turn on the round's questions, and the answers arrive after `/wandr:spec` in the next prompt, like the approval. Log every answer in Clarifications (Q → A) and write it into the section it affects.
5. **Self-check.** Before asking for approval: no AC restated from the issue, every AC and edge case mapped to a seam, no open markers, no "N/A" sections, the vocabulary of `docs/`.
6. **Approve.** The human approves explicitly in chat ("aprobado"). Only then does the status become `ready`, and the ADR candidates the human didn't exclude are written as [ADRs](#adrs).
7. **Stop.** Name the next step, `/wandr:plan`, and end the turn.

#### Status

The status answers one question at a glance, without asking Claude or rereading the spec: *what does the human need to do next?*

| Status | Next action for the human |
| --- | --- |
| `drafting` | Nothing: the agent is exploring or writing (visible if the turn is cut) |
| `insufficient-issue` | Fix the issue (the one line says what's missing), then run `/wandr:spec` again |
| `needs-split` | Split the issue and follow the spec's to-do |
| `needs-answers` | Answer the `[NEEDS CLARIFICATION]` questions |
| `needs-approval` | Read it, then approve or request changes |
| `ready` | Run `/wandr:plan` |

Open questions always win: a spec with markers is `needs-answers`, never `needs-approval`.

**Re-entry.** When `spec.md` already exists, `/wandr:spec` resumes from its status: `drafting` continues, `needs-answers` takes the answers, `needs-approval` applies the requested changes, and `insufficient-issue` runs the gate again against the current issue. `ready` and `needs-split` are reported and left as they are. The self-check runs before every request for approval, so hand edits are checked too.

#### Template

The template lives in the skill folder (`template.md`) and is the same every time. Sections that don't apply are deleted, never filled with "N/A", so a trivial issue gets a mini spec scaled to its size and avoids over-specifying[4]; the stage itself is never skipped.

| # | Section | Required | Content |
| --- | --- | --- | --- |
| 1 | Header | Yes | `Status: … · Issue: [moralesbang/wandr#N](…)` |
| 2 | Decisions | Yes | D1, D2…: contracts, schema, error bodies, behavior. Each with its trade-off when there was one, and marked **ADR candidate** when it passes the [ADR bar](#adrs) |
| 3 | Assumptions | No | The defaults the agent chose, for the human to correct |
| 4 | Edge cases & failures | Yes | E1, E2…: invalid input, concurrency, permissions, empty states… Each one maps to a test |
| 5 | Testing decisions | Yes | Each AC and edge case → the seam that proves it. Prefer existing seams and the highest one; the fewer seams, the better (ideally one)[2] |
| 6 | Clarifications | When there were questions | Q → A |
| 7 | Added acceptance criteria | No | ACs approved in chat, marked "added by spec" |
| 8 | Out of scope | No | Only what the spec adds to the issue's out of scope |
| 9 | Risks & rabbit holes | No | Known traps and how to avoid them, so Build doesn't get derailed[5] |

**Paths and snippets.** Module and file paths are allowed. Snippets only for contracts, schemas or types: the decision itself, not its implementation. Never line numbers or function bodies.

- ❌ "In `apps/api/src/auth/session.ts:42`, `validateSession()` runs `if (row.expiresAt < now) await db.delete(...)`."
- ✅ "The `auth` module exposes `requireSession`. An expired session that arrives with a request is deleted then, and the request gets 401."
- ✅ `Credentials = { email, password }`, or a table of routes.

#### Lifecycle

- **Spec-first.** The decisions with trade-offs live in the spec; the plan only breaks them into tasks.
- If a later stage finds a change of scope, the spec isn't reopened: it goes to the job's inbox for the human to triage.
- When the job ends, the spec is deleted with the job folder: what outlives it are its ADRs and the pull request. A later change to the feature is a new issue with its own spec.

#### Not in scope (deliberately left out)
Separate success criteria (the issue's ACs are the oracle), EARS or Gherkin notation, Always/Ask/Never agent boundaries (they belong to Build or `CLAUDE.md`), an Alternatives section (the trade-off goes inside each decision), and a key-examples section (examples live in edge cases and tests).

### 02 – Plan
Break the spec into small, verifiable tasks in dependency order[1]. Plan marks which tasks can run in parallel, without chasing parallelism.

The plan takes the spec as correct and complete: it breaks the decisions into tasks and never goes back to the spec. It is the `wandr:plan` skill of the local plugin. No code is written during planning.

#### Contract

- **Input**: the job's `job.json`, run from the job's worktree, plus `spec.md` with status `ready`. Any other status: Plan refuses, reports it and writes nothing.
- **Output**: `plan.md` (the guide) and [`todo.md`](#to-do) (the checklist Build ticks), in the job folder.

#### The task

A task is a **vertical slice** (tracer bullet)[2]: a narrow but complete path through every layer it needs, that leaves the system green and is verifiable on its own. The hard limit: **it fits in one fresh context window**.

**When to split a task.** The only hard rule is one context window. These are symptoms that a task is too big[1]:

- Its title needs an "and": it's two tasks.
- It touches two subsystems that don't depend on each other (e.g. auth and billing).
- It touches more than ~5 files.

**Wide refactors** are the exception[2]. A mechanical change whose blast radius fans across the codebase (rename a column, retype a shared symbol) isn't forced into a slice: it's sequenced as *expand* (new form beside the old) → *migrate* (call sites in batches, each green) → *contract* (delete the old form, blocked by every batch).

#### Intent, not verdict

- Each task cites in `Closes:` what it intends to close from the spec: ACs (AC1…), edge cases (E1…) and decisions (D1…). It never restates them and never creates ACs of its own.
- Tasks with nothing to close (prefactor, spike) carry a one-line `Done when`.
- `Closes:` is intent. Whether an AC is actually met is decided by Verify, against the spec and the issue, never by Plan or Build.

#### Gaps in the spec

The spec is never reopened, never improved, never sent back. Every gap is resolved inside the plan, by its kind[3]:

| Gap | What Plan does |
| --- | --- |
| A *how* (technical, structure, sequencing) | Decides it in **Plan decisions** (P1, P2…), with its trade-off. Marked **ADR candidate** when it passes the [ADR bar](#adrs) |
| Can't be known without trying | A time-boxed **spike** as the first task, with a default if it doesn't conclude |
| A *what* (product, behavior) | Picks the most conservative reading that satisfies the ACs, records it in **Assumptions** and adds an entry to the inbox |

Anything that contradicts or misaligns with the spec is never fixed here: it's a `contradiction` entry in the [inbox](#inbox), and the plan goes on.

#### Process

1. **Explore.** A Sonnet subagent explores only what the plan needs: the touch points, the existing seams, and **prefactor opportunities**: behavior-preserving refactors that make the change easy before making the easy change[2]. E.g. extract a function the feature will reuse, or introduce the seam the spec's test needs.
2. **Draft.** Fill the template and write `todo.md`. Order the tasks by:
   1. Prefactors and spikes first.
   2. Dependencies satisfied.
   3. Riskiest first (fail fast)[1].
   4. Every task leaves the system green.
3. **Mark parallelism, don't chase it.** Each task declares `Blocked by`. Two tasks can run in parallel when neither blocks the other and they share no files (by their `Files likely touched`). Always sequential: migrations, shared state, and shared contracts (define the contract first, then parallelize)[1]. Whether to actually run them in parallel is Build's call.
4. **Self-check.** Before asking for approval. A script in the skill folder checks the mechanical items (coverage, `Closes` or `Done when`, "and" in titles, the `Blocked by` graph, "N/A", assumption links), lists the tasks that can run in parallel, and writes `todo.md`; the agent judges the rest.
   - Full coverage: every AC, edge case and decision of the spec appears in some `Closes:`.
   - Every task points to the spec, or is a prefactor or a spike.
   - No task exceeds one context or has an "and" in its title.
   - `Blocked by` is acyclic, and parallel tasks share no files.
   - No AC restated, no line numbers or function bodies.
   - Every assumption is linked to its inbox entry.
   - No "N/A" sections.
5. **Approve.** The human reviews, especially Assumptions, Plan decisions and the inbox entries, and approves explicitly in chat. Changes requested here are to the plan (order, split), never to the spec. Only then does the status become `ready`, and the ADR candidates the human didn't exclude are written as [ADRs](#adrs). When Plan wrote to the inbox, the approval request says so ("2 entries sent to the inbox").
6. **Stop.** Name the next step, `/wandr:build`, and end the turn.

#### Status

| Status | Next action for the human |
| --- | --- |
| `drafting` | Nothing: the agent is exploring or writing |
| `needs-approval` | Read it (Assumptions, Plan decisions, inbox entries first), then approve or request changes |
| `ready` | Run `/wandr:build` |

There is no `needs-answers`: Plan doesn't ask, it assumes and records.

**Re-entry.** When `plan.md` already exists, `/wandr:plan` resumes from its status: `drafting` continues, `needs-approval` applies the requested changes (and regenerates `todo.md`), `ready` is reported and left as it is. If the human edited the plan by hand, the self-check runs again. Plan never overwrites a `todo.md` with ticked boxes[1].

#### Template

Same rule as the spec: the template lives in the skill folder (`template.md`), and sections that don't apply are deleted, never filled with "N/A".

| # | Section | Required | Content |
| --- | --- | --- | --- |
| 1 | Header | Yes | `Status: … · Issue: [moralesbang/wandr#N](…) · Spec: spec.md` |
| 2 | Plan decisions | No | P1, P2…: the *how* decisions the spec left open, with trade-off, **ADR candidate** when it applies |
| 3 | Assumptions | No | A1, A2…: conservative readings of a *what*, each linked to its inbox entry |
| 4 | Tasks | Yes | T1, T2…, each with `Closes`, `Blocked by`, `Proof` (the seam that proves it), `Files likely touched`, and `Done when` (prefactor and spike only) |
| 5 | Coverage | Yes | Every AC, edge case and decision → the task that closes it |

**Paths and snippets.** Same rule as the spec.

**Example** (issue #42, abridged):

```markdown
Status: ready · Issue: moralesbang/wandr#42 · Spec: spec.md

## Assumptions
A1. "Lock after 5 attempts" counts per email, not per IP. → inbox #1

## Tasks
### T1 · Prefactor: extract `requireSession` from the login handler
- Closes: — (prefactor)
- Blocked by: —
- Proof: `auth` unit seam (existing)
- Files likely touched: `apps/api/src/auth/session.ts`, `apps/api/src/routes/login.ts`
- Done when: current tests green, no behavior change

### T2 · Login returns a session
- Closes: AC1, D1
- Blocked by: T1
- Proof: `api` e2e seam
- Files likely touched: `apps/api/src/auth/session.ts`, `apps/api/src/routes/login.ts`

### T3 · Expired session → 401
- Closes: AC2, E1
- Blocked by: T2
- Proof: `api` e2e seam
- Files likely touched: `apps/api/src/auth/session.ts`

### T4 · Login rate limit
- Closes: AC3, D2, E2
- Blocked by: T2
- Proof: `auth` unit seam
- Files likely touched: `apps/api/src/auth/rate-limit.ts`, `apps/api/src/routes/login.ts`

## Coverage
AC1→T2 · AC2→T3 · AC3→T4 · E1→T3 · E2→T4 · D1→T2 · D2→T4
```

T3 and T4 can run in parallel: neither blocks the other and they share no files.

#### Not in scope (deliberately left out)
Per-task acceptance criteria (the issue's ACs are the oracle), size estimates per task (the one-context limit already filters), human checkpoints during Build, and GitHub sub-issues per task.

### 03 – Build
Implement the plan, test first. The plan breaks the job into tasks, so this stage is a sum: every task is built, and when all of them are done the work is reviewed and handed to Verify. It is the `wandr:build` skill of the local plugin, based on Matt Pocock's `implement`[2].

```math
\sum_{n=1}^{N} h(i(j(k(x))), n)
\qquad \text{where } h \text{ is Build and } n \text{ is the task}
```

#### Contract

- **Input**: the job's `job.json`, run from the job's worktree, plus one of:
  - `plan.md` with status `ready` and its `todo.md` (the **plan path**);
  - `verification-report.md` with status `fixes-needed` (the **one-shot path**).

  When the report says `fixes-needed`, it wins: the plan was already built. Anything else: Build refuses, reports it and writes nothing.
- **Output**: commits on the job's branch, `todo.md` fully ticked with status `ready`, and the inbox. Build writes no report of its own: Verify judges the work against the spec and the issue, never against what Build says about itself.
- Build only reads `plan.md` and only ticks `todo.md`. What it finds out of scope, or that the plan didn't foresee, goes to the inbox ("noticed but not touching"[1]), never into the plan.

#### Orchestration

The `/wandr:build` session is the **orchestrator**: it never writes code. It dispatches **one fresh subagent per task**, giving it only that task's section of `plan.md` and the spec, and it ticks `todo.md` when the task lands green. The human talks only to the orchestrator.

Every task, finding and suite fix runs as the plugin's **`wandr:task` agent**, on Sonnet like every subagent Build dispatches (the review included). Its body carries the task loop, which a teammate receives as part of its system prompt; the brief, from the skill's `template.md`, carries only the task. A subagent starts in the orchestrator's directory whatever the worktree, so the brief names the task's worktree by its absolute path, and every edit and command happens there. A script in the skill folder routes the build, picks each wave, ticks `todo.md` and creates the task worktrees.

**Only the orchestrator writes the job folder** (`todo.md`, `inbox.md`). Task worktrees have no `.jobs` link: a subagent puts its inbox entries in its report, and the orchestrator appends them.

**Waves.** The orchestrator takes the *ready* tasks (every `Blocked by` ticked) that the plan allows to run together, and launches them as a **wave** of up to **3** subagents:

1. Each subagent works in its own worktree, `.claude/worktrees/<n>-<slug>--<task>` on the branch `<job-branch>--<task>`, branched from the tip of the job's branch. Build creates and merges these worktrees itself with git; it doesn't rely on automatic worktree isolation.
2. A task with no partner in its wave runs alone, the same way.
3. Before reporting done, each subagent merges the tip of the job's branch into its own branch and runs its tests again, so it resolves conflicts with the task's context at hand[2].
4. The orchestrator integrates the task branches into the job's branch **one at a time**, running the tests after each merge, so a broken merge points to one task.
5. The next wave starts from the new tip.

**Merge conflicts.** Parallel tasks share no files, so a conflict comes from a side file (lockfile, barrel, generated route). The orchestrator resolves it and runs the tests of both tasks: green, it goes on; red, it stops with `needs-you`. Either way it writes a `weak-spot` to the inbox: the conflict shows a gap in the plan.

**Communication.** A wave runs as an agent team: the orchestrator is the lead and each task is a teammate. Teammates talk for **coherence**, never to negotiate:

- **Notices** to everyone: "I created helper X in Y", "I named this concept Z", "seam W behaves like this".
- **Direct questions** to the owner of a file, instead of editing it.
- **Never**: editing another task's files, or changing a shared contract by agreement between teammates. That goes to the orchestrator, which sends it to the inbox.

Teammates copy the lead on every message. Teammates don't load a subagent definition's skills, so the `wandr:task` agent's body tells it to run `tdd` itself. Agent teams are enabled in `.claude/settings.json`; with them on, any subagent spawned with a `name` becomes a teammate, so the other stages spawn their subagents without one. If agent teams aren't enabled, the wave runs without communication and Build says so; it never fails because of it.

#### The task loop

Every subagent follows Matt Pocock's `tdd` skill as is[2]:

- **Seams are already agreed.** The seam under test is the task's `Proof`, approved with the plan, so the subagent never asks for confirmation. If that seam turns out unusable, it uses the highest existing seam that proves the behavior and reports a `weak-spot` for the inbox. It never invents a seam: that's a design decision that belongs to the spec.
- **Vertical, one slice at a time**: one test → the minimal implementation → repeat.
- **Red for the right reason**: the test must fail for the expected reason before any code is written.
- **Mock only at system boundaries.** No tautological tests. The standards in `knowledge/standards/testing.md` apply (T-009, T-010).
- **Refactoring is not part of the loop**: it belongs to the review at the end.
- Every AC and edge case the task cites in `Closes:` ends with at least one test at its seam.

**Per task**: run the affected tests and applicable workspace typecheck and lint, including affected consumers of shared contracts. Reserve the full suite for the integrated commit. Then one commit with the `commit-name` skill, given the issue, the task's ID and why (e.g. `feat(auth): login returns a session (T2)`, with `Refs: #42`).

**Stuck.** There is no retry counter: the subagent iterates until green. When it can't move forward (no new hypothesis, can't reproduce the failure) it runs `diagnosing-bugs`. If that stops too, it reports to the orchestrator what it tried, its ranked hypotheses and what it needs from the human, and Build becomes `needs-you`. The human decides with the orchestrator, which dispatches the task again with the decision in its brief. The `maxTurns` of `wandr:task` is the safety net, and reaching it counts as a stop. The docs guarantee it only for a subagent; for a teammate it is not documented. When a task stops inside a wave, its sibling tasks finish and integrate before the orchestrator stops.

#### Closing the build

1. **Review**, once per issue, over the whole diff of the branch (`main...HEAD`), in a fresh subagent that didn't write the code. Only the **Standards** axis of Matt Pocock's `pocock-review`[2]; the Spec axis is Verify's job:
   - violations of `knowledge/standards/`, citing the rule;
   - Fowler's baseline smells (the repo's standards win over them; tooling-enforced rules are skipped);
   - simplification opportunities.
2. **Apply.** The same subagent applies what it found. Behavior-preserving changes (simplify, rename, remove duplication) are applied with the existing tests untouched and focused checks green, in `refactor:` commits. A change that needs a test to change isn't a refactor of this step: redesigns and behavior changes go to the inbox as `follow-up` or `weak-spot`.
3. **Full suite.** On the clean final integrated commit, use [local test evidence](../.claude/skills/wandr/reference/test-evidence.md). Run the suite only when there is no matching receipt. If a check exposes a code failure, dispatch a fix subagent and repeat on the resulting commit. Missing prerequisites or evidence errors block the gate; they are not code failures.
4. **Stop.** Status `ready`, name the next step, `/wandr:verify`, and end the turn.

#### The one-shot path

With `verification-report.md` in `fixes-needed`, Build first appends the report's findings to `todo.md` as `F1…Fn` lines and sets the status back to `building`. Each finding is a task, run **sequentially** in the job's worktree, with no waves: a test that reproduces it, then the fix, then its commit (citing the finding, e.g. `(F1)`), then its line is ticked. Review **only the fixes' diff**, from the commit before the first one that cites a finding, then ensure full-suite evidence for the final commit. The verification budget is spent, so it ends `ready` and names `/wandr:ship`. A later `/wandr:build` reuses matching evidence before reporting `ready`.

#### Status

The status lives in the first line of `todo.md`, the only artifact Build changes. Build adds it on its first run.

| Status | Next action for the human |
| --- | --- |
| `building` | Nothing: the orchestrator is working |
| `needs-you` | Talk to the orchestrator about the stuck task or the merge conflict, and decide |
| `ready` | Run `/wandr:verify` (or `/wandr:ship` after the one-shot path) |

**Re-entry.** `/wandr:build` resumes from the first unticked task (or F-line) whose blockers are ticked. For a wave cut halfway, the orchestrator inspects each task's worktree: green commits with the job's tip merged are integrated and ticked; anything else is discarded and the task starts again from scratch.

#### Not in scope (deliberately left out)
A rolling frontier instead of waves, human checkpoints during Build other than `needs-you`, retry budgets, and a build report.

### 04 – Verify
Verify asks one question: *are we building the product right?* It is the gate between Build and Ship that judges the finished work against the artifacts that define what we build: the issue and the spec. It is the `wandr:verify` skill of the local plugin. Verify never writes code.

If the work needs adjustments, Verify sends a verification report back to Build, which fixes it once and passes the baton straight to Ship.

#### Contract

- **Input**: the job's `job.json`, run from the job's worktree, with `plan.md` in `ready`, `todo.md` in `ready` with every task ticked and no F-lines (the plan path), and no `verification-report.md` yet. Anything else: Verify refuses, reports it and writes nothing (an existing report is handled by re-entry, below).
- **Output**: `verification-report.md` and inbox entries.
- **The oracle** is the issue (ACs, out of scope) and the spec (Decisions, Edge cases, Testing decisions, Added ACs, Out of scope). `plan.md` and `todo.md` are intent, never evidence. The inbox is read only so nothing is reported twice.

#### The verifier

The `/wandr:verify` session is the **orchestrator**. It dispatches **one fresh subagent**, the plugin's **`wandr:verifier` agent** (model **Opus**, effort **medium**), one that never saw the build, and gives it only the issue, the spec, the inbox (to avoid repeats) and the diff from the merge base with `origin/<base>` to `HEAD` (local `main` may be stale). The agent has no `Edit` or `Write` (its tools are `Read`, `Grep`, `Glob` and `Bash`), and its body limits `Bash` to git reads and search: a plugin agent can't set `permissionMode`, so that limit is an instruction, not a guarantee. It never reads `plan.md` or `todo.md`. It is dispatched without a `name`, so it is never a teammate.

The verifier returns the report's verdicts and findings, and its inbox entries. The orchestrator writes them, unchanged: a script in the skill folder checks the report against the spec (one verdict per AC, edge case and decision, every finding linked to its items) and the orchestrator sends any failure back to the verifier, never changing a verdict itself. Issue ACs the spec never cited are the verifier's to list; no script can see them.

#### Evidence

The verifier **runs no tests**. The orchestrator checks Build's local evidence for the exact commit before dispatch and before closing the report. Only on a miss may the orchestrator run the local automated suite to produce evidence. CI in Ship is unchanged. Verify does **no manual QA**: that's the human's review of the pull request.

For each AC, edge case and decision, the verifier reads the diff and looks for the test that asserts the behavior at the seam named in the spec's Testing decisions:

| Verdict | Meaning |
| --- | --- |
| `met` | The code does it and a test at its seam asserts it. The report cites the test (for a decision with no test, the code that follows it) |
| `not met` | The code doesn't do it, or does it differently than the spec decided |
| `unproven` | The behavior seems to be there, but no test at its seam asserts it |

`not met` and `unproven` are **findings** (F1…Fn).

#### Findings and the inbox

A finding is only what Build can fix without reopening the spec. The rest goes to the [inbox](#inbox):

- The spec or the issue is wrong, or the work reveals new scope → `follow-up`.
- Changes outside the scope of the issue or the spec → a finding when they break an AC or a decision, otherwise a `weak-spot`.

An inbox entry doesn't mean the job went wrong. The gate guarantees that the work does what the issue and the spec ask; what turns up along the way is for the human to triage.

#### Report

The template lives in the skill folder (`template.md`). Example (issue #42, abridged):

```markdown
Status: fixes-needed · Issue: moralesbang/wandr#42 · Spec: spec.md

## Verdicts
| Item | Verdict | Evidence |
| --- | --- | --- |
| AC1 | met | `api` e2e: "login returns a session" |
| AC2 | met | `api` e2e: "expired session → 401" |
| AC3 | not met | → F1 |
| E2 | unproven | → F2 |
| D1 | met | `auth` exposes `requireSession` |

## Findings
### F1 · not met · AC3
- What: the lock counts attempts per IP; D2 decided per email.
- Where: `apps/api/src/auth/`

### F2 · unproven · E2
- What: concurrent logins seem handled, but no test at the `auth` unit seam asserts it.
```

Build's one-shot path turns the Findings into the F-lines of `todo.md`, reading each heading, so it is always `### F<k> · <not met | unproven> · <item>`. One finding may name several items when one fix closes them all.

#### Process

1. **Check** the input.
2. **Begin.** Write the report's status line, `verifying`, before the work.
3. **Verify.** Dispatch the verifier.
4. **Write** the report and check it; then the inbox entries.
5. **Close.** Last, the script sets the status the findings decide: `fixes-needed` when there is any, `passed` otherwise. The agent never picks it.
6. **Stop.** Name the next step, `/wandr:build` (`fixes-needed`) or `/wandr:ship` (`passed`), and end the turn.

#### Status

The status lives in the first line of `verification-report.md`.

| Status | Next action for the human |
| --- | --- |
| `verifying` | Nothing: the verifier is working |
| `fixes-needed` | Run `/wandr:build` (the one-shot path) |
| `passed` | Run `/wandr:ship` |

**Re-entry.** `verifying` starts the verification again. `fixes-needed` and `passed` are reported and left as they are, naming the next step; once the one-shot path is done (`todo.md` in `ready`, every F-line ticked), that step is `/wandr:ship` even though the report still says `fixes-needed`.

**One verify per job.** The verification budget is 1/1: after the one-shot path, Build hands the work straight to Ship.

#### Not in scope (deliberately left out)
Test execution by the verifier, manual QA, verifying again after the one-shot path, and judging against the plan.

### 05 – Ship
Deliver the verified work as a pull request and see it through CI and the human's review, without ever merging it. It is the `wandr:ship` skill of the local plugin.

It takes ideas from Claude Code's native `/ship` (watch the pull request, never merge) but not its review: Build already reviewed the code and Verify judged it.

#### Contract

- **Input**: the job's `job.json`, run from the job's worktree, plus `verification-report.md` with either:
  - status `passed`; or
  - status `fixes-needed`, every F-line of `todo.md` ticked and `todo.md` in `ready` (the one-shot path is done).

  Anything else: Ship refuses, reports it and writes nothing.
- **Output**: the pull request on GitHub, its number in `job.json` (`pr`), the commits of the fixes, and the inbox. Ship writes no artifact of its own: the pull request is its record, since `.jobs/` never reaches GitHub.

#### Process

1. **Check** the input.
2. **Rebase** onto the job's base branch (`base` in `job.json`, `main` today) as fetched from `origin` (the local copy may be stale). ADRs the branch adds whose number the base already took are renumbered by the skill's script, which also fixes references to the old file name, and committed with `commit-name` (see [ADRs](#adrs)): git sees no conflict there, since the slugs differ. On a conflict, Ship resolves it and runs the affected tests: green, it goes on and writes a `weak-spot` to the inbox; red, it aborts the rebase and stops with `needs-you`.
3. **Open** the pull request against the base as a **draft**, after pushing the branch (with `--force-with-lease`: a cut turn may have pushed it before the rebase, and with no pull request its history isn't shared yet). The title is a Conventional Commits header with `commit-name`'s types (e.g. `feat(auth): lock the account after failed sign-ins`). The body is written with Matt Pocock's `pr` skill[2] (Summary, Evidence, Merge Danger), plus `Closes #N`. The verification report doesn't go into it, and neither the title nor the body carries an attribution line.
4. **Record** the pull request's number as `pr` in `job.json`.
5. **Watch.** Ship binds the pull request to its session and turns on the desktop app's **Auto-fix**, which wakes the session on a red CI, a conflict or a review comment. Outside the desktop app, or when Auto-fix can't be turned on, Ship asks the human to type `/steward` instead. A headless run (`claude -p`) skips the watch: whoever runs it starts `/wandr:ship` again on a red CI, a conflict or a review comment. Ship never turns on auto-merge.
6. **Ready.** Auto-fix wakes the session on failures, never on a green CI, and Ship never polls CI. So Ship reads the pull request's checks once, when it opens it, on every wake-up and on every re-entry, after renumbering any ADR that a later merge into `main` made clash: all green, it marks the pull request *ready for review* and tells the human; still running, it tells the human the pull request stays a draft and to run `/wandr:ship` again once CI is green.

#### Fixes

Each red CI, conflict or batch of review comments goes to a Sonnet **subagent**, spawned without a name so it doesn't join the agent team, with only the failure or the comments and the diff. These are usually small, so it fixes them with Claude Code's general knowledge: neither `tdd` nor `diagnosing-bugs` is required. Every commit goes through `commit-name` and is pushed as is. Once the pull request exists, its history is shared: a conflict with the base is resolved by merging it from `origin` into the branch, never by rebasing. If the subagent can't solve it, Ship stops with `needs-you` and says what it tried.

**Review comments.** Each comment ends in exactly one outcome, replied in its thread: fixed in a commit, answered, or answered as a follow-up. A comment that would open scope or reopen the spec is answered as a follow-up and written to the inbox, never implemented. What the human chooses to take on later is an issue they file, not work for Ship.

#### Status

The status is the pull request's state on GitHub, plus `needs-you`, which Ship reports in chat.

| Status | Next action for the human |
| --- | --- |
| `draft` | Nothing while Ship fixes CI; once CI is green, run `/wandr:ship` again if Ship said the pull request stays a draft |
| `needs-you` | Talk to Ship about the fix or the conflict it couldn't solve, and decide |
| `ready-for-review` | Review the pull request (see [Where you step in](#how-to-use)) |
| `merged` | Nothing: [post-ship](#post-ship) runs `/wandr:retro <n>`, `/wandr:inbox <n>` and `/wandr:teardown <n> --merged` |

**Re-entry.** When `job.json` already has a `pr`, or `gh` finds a pull request for the job's branch that a cut turn left unrecorded (Ship records it then), `/wandr:ship` opens no new pull request: it binds the existing one again and continues from its state. A draft with CI green is marked ready; a merged one names the post-ship steps; a closed one is the human's call.

#### Not in scope (deliberately left out)
Merging, a review of its own, release, deploy and staged rollouts (Addy Osmani's `shipping-and-launch`[1]: feature flags, canaries, rollback plans), and the job's cleanup (that's [teardown](#teardown)).

### Post-ship
Three steps after the human merges the pull request, always in this order and each in a new session from the main checkout. They sit outside $F$: they improve the process, not the product. In the factory they run on their own once the merge is seen (see [The factory](#the-factory)); by hand, run them one after another.

#### Retro
The `wandr:retro` skill, run as `/wandr:retro <n>`. It **always runs** on a merged job: teardown refuses `--merged` without it. Its method is Matt Pocock's `retro`[2], installed as is in `.claude/skills/retro/`; `wandr:retro` points it at the job and writes its candidates where they get acted on.

- **Reads**: the transcripts of the job's sessions (a script lists them), the repo's steering files (`CLAUDE.md`, standards, checks), the job's inbox and verification report, and the pull request's reviews and CI.
- **Writes**: at most five candidates, ranked by severity, as inbox entries `From: #<n> / retro` (`weak-spot` when the environment let a mistake through or cost time, `follow-up` otherwise), and `retro.md` with status `done`, one line per candidate linked to its entry. A script checks the links.
- It changes nothing else: which candidates are worth doing is decided through the issues the inbox files.

#### Inbox
The `wandr:inbox` skill, run as `/wandr:inbox <n>`. It empties the job's [inbox](#inbox-1), retro candidates included: every `open` entry ends as exactly one of

| The entry | Ends as |
| --- | --- |
| already resolved on the merged branch, or obsolete | `discarded`, with why |
| covered by an open issue | `discarded` as `duplicate of #M`, with a comment on #M naming the job and the entry |
| a `contradiction` or `weak-spot` | `promoted → #M`: a new issue with status Todo |
| a `follow-up` | `promoted → #M`: a new issue with status Backlog |

The agent decides which row each entry is (it checks the merged code before discarding, and reads a candidate issue before calling an entry its duplicate); a script in the skill folder does everything on GitHub and in the job folder: it picks the status from the entry's type, sets the issue's type, rewrites each entry as soon as its GitHub side is done and reuses an open issue with the same title, so a cut run is finished by running it again. Once nothing is `open`, it writes `inbox-report.md` (status `done`): the one summary the human gets when the job closes.

#### Teardown
Closes a job. It is the `wandr:teardown` skill of the local plugin, run as `/wandr:teardown <n> --merged` or `--abandoned`.

The work is deterministic: a Python script in the skill folder does the cleanup, and the skill runs it, reads its output and reports what was removed and what was left. The script finds the main checkout itself, so it runs from there or from the job's worktree; the session ends its turn right after, since a worktree session's folder is gone.

- **Refuses** while the inbox has `open` entries (run `/wandr:inbox` first), for `--merged` while `retro.md` isn't `done` (run `/wandr:retro` first), while the worktree has uncommitted changes, or when `job.json` already has `closed`.
- `--merged` checks with `gh` that the pull request is merged, is for the job's branch, and merged the local branch's tip, before deleting anything.
- `--abandoned` is for a job that dies without a pull request (e.g. a spec in `needs-split`), or whose pull request was closed without merging. The flag is the human's explicit decision.
- **Removes** the worktree and the local and remote branch (when they exist), and adds `closed` (the date) and `outcome` (`merged` or `abandoned`) to `job.json`. The job folder stays whole: `.jobs/` keeps a local record of past jobs.
- **Re-entry.** `closed` is written last, and each check applies only while its object still exists, so a cut teardown is finished by running the same command again.

#### The factory
On the server, one Kanban card carries the whole job and a runner deduces the next stage from the job folder. Ship blocks the card at the merge gate (`ship · awaiting-merge`). A poller (a webhook once the server has a public URL) watches each pull request parked there: a merge unblocks the card, and the runner goes on with retro → inbox → teardown in one run; a red CI or a review that requests changes unblocks it with the failure as the answer, and ship runs again and comes back to the gate. Only teardown completes the card, with the inbox report as its summary, sent to the human as one message.

## Shared artifacts
What more than one stage reads or writes.

### Job folder
`.jobs/<n>-<slug>/`, where `<n>` is the issue number and `<slug>` the part of the branch name after `<n>-`. Start creates it in the main checkout; each worktree reaches it through the `.jobs` symlink. It holds `job.json`, `spec.md`, `plan.md`, `todo.md`, `inbox.md`, `verification-report.md`, and after the merge `retro.md` and `inbox-report.md`.

`.jobs` is ignored by git, without a trailing `/` so each worktree's symlink is ignored too: it never reaches GitHub.

### `job.json`
It answers *where*, *what* and *whether the job is over*, never *in which state* a stage is: that status lives in each stage's artifact. Start writes it. A field is added only when a stage needs it: Ship adds `pr`, and [teardown](#teardown) adds `closed` and `outcome`, so the job passes into the past.

```json
{ "issue": 12, "title": "…", "slug": "…", "branch": "…", "worktree": "…", "base": "main", "pr": 57, "closed": "2026-12-10", "outcome": "merged" }
```

### To-do
`todo.md` is a separate file, a flat checklist with one line per task and nothing else (no times, no metadata)[1]. The one exception is the status line Build adds on top when it starts:

```markdown
Status: building

- [x] T1 · Prefactor: extract `requireSession` from the login handler
- [x] T2 · Login returns a session
- [ ] T3 · Expired session → 401
- [ ] T4 · Login rate limit
```

Plan writes it with every box unticked and no status line. Build ticks a box when its task is done, and resumes from the first unticked task whose blockers are ticked. Once the plan is `ready`, `plan.md` is read-only: `todo.md` is the only thing that moves.

### Inbox
`inbox.md` collects what has to be looked at outside the flow: what contradicts the spec, what was left weak, what should become new work, and the retro's candidates. It never blocks a stage. After the merge, [`/wandr:inbox`](#inbox) resolves every entry into a discard, a comment on the open issue it duplicates, or a new issue.

Entries are appended and never deleted; only `/wandr:inbox` changes their status, adding a `Resolution:` line. Each entry:

```markdown
### 1 · contradiction · open
- From: #42 / plan
- What: AC3 says "lock the account" but D2 only rate-limits the endpoint.
- Meanwhile: A1, rate-limit per email.
```

- **Type**: `contradiction` (clashes with the spec), `weak-spot` (left weak), `follow-up` (new work).
- **Status**: `open`, `promoted → #M`, `discarded`.

### ADRs
Architecture decision records follow Matt Pocock's format[2]. They live in `docs/adr/NNNN-slug.md`.

- **The bar.** A decision is an ADR only when it is **hard to reverse**, **surprising without context** and **the result of a real trade-off**. If any of the three is missing, it isn't one: offer ADRs sparingly.
- **The template.** A title and one to three sentences of context, decision and why: an ADR can be a single paragraph. **Considered Options** and **Consequences** are optional sections. There is no Status field: it goes stale.
- **Superseding.** When a decision changes, a new ADR lists the old one under Considered Options, and the old one is deleted (git keeps it).
- **When.** Spec and Plan mark decisions as **ADR candidate**. When the human approves the spec or the plan, the stage writes the approved candidates with the `adr` skill in the job's worktree, which commits each one with `commit-name`. Build doesn't write them.
- **Numbers.** The number is the next free one in the worktree when the ADR is written. If two jobs take the same number, Ship renumbers the branch's ADR: when it rebases the branch onto `main`, and again whenever it wakes while the pull request is open, since another job may merge the same number in the meantime.
- **Readers.** Every stage respects the ADRs in the area it touches. Code doesn't point to them: agents find them in `docs/adr/`.

## Support skills
Small skills every stage calls, so the same thing is always done the same way. They are assumed to exist here and are defined on their own.

| Skill | Does |
| --- | --- |
| `branch-name` | Names a branch `<type>/<n>-<slug>` from an issue, with a small model (Haiku), using `commit-name`'s types. The caller decides what to do with the name |
| `commit-name` | Writes and makes the commit, in [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/). It runs inline in the caller's context, which already holds the change: a fork pays a fresh context for one line. The caller passes `worktree`, `issue`, `task` and `why`. Every commit but merges goes through it |
| `adr` | Writes an [ADR](#adrs) with the template and the bar |

Git and pull requests have no support skill: the agent handles them with its general knowledge.

## Next steps
Work deliberately left out of the first version of the skills.

- **Evals.** No skill has evals yet. Each stage skill should get at least three scenarios, run against a real job, before its behavior is trusted: the main path (a valid input that reaches the stage's final status), a refusal (an input the contract rejects, with nothing written), and a re-entry (the stage resumed from an existing artifact's status). Each scenario states its input and the checkable result: the artifact's status, the files written or left untouched, and the next command named. Until then, a skill is checked only by its scripts' own tests and by use.

## References
- [1] Addy Osmani, [agent-skills](https://github.com/addyosmani/agent-skills)
- [2] Matt Pocock, [skills](https://github.com/mattpocock/skills)
- [3] GitHub, [Spec Kit](https://github.com/github/spec-kit)
- [4] Birgitta Böckeler, [Understanding spec-driven development: Kiro, spec-kit and Tessl](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- [5] Ryan Singer, [Shape Up, ch. 6: Risks and Rabbit Holes](https://basecamp.com/shapeup/1.5-chapter-06)
