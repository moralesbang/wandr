# Wandr – Software Development Life Cycle

## Skills
Stages of the life cycle mapped as skills (defined from top to bottom) for `wandr:` local plugin.

Mental model based on math composable functions. This means every stage is treat conceptually as a function independent that is evaluate with the result of the inner function (e.g. `/ship` is dispatched with the result of `/review. A conceptual result that is the work reviewed in a form of report).

```math
F = f \circ g \circ h \circ i \circ j \circ k
```

### 06 – Ship
Deliver and watch for the CI. If _red_ it proactively fixes the errors, else it makes it ready for Human review letting this know to the user.

### 05 – Review
Review the code and simplify without changing its behaviour. Then it searchs for smells and antipatterns, proposing a short action plan taking all the important refactors before shipping.

### 04 – Verify
This ask a question: "Are we building the product right?". This is an extra gate that make a pass over the work done against the spec and issue (artifacts that defines what we are building). If adjustments are needed it sends a verification report to building stage to make the fixes, after that pass the baton straight to the review stage.

```mermaid
flowchart LR
    Build["Build"]
    Verify["Verify (1/1)"]
    Review["Review"]

    Build -->|"Initial build complete"| Verify
    Verify -->|"Fixes needed: send verification-report"| Build
    Build -->|"Fixes applied: verification budget exhausted"| Review
    Verify -->|"No fixes needed"| Review

    classDef build fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a
    classDef verify fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f
    classDef review fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d
    class Build build
    class Verify verify
    class Review review

    linkStyle 0 stroke:#2563eb,stroke-width:2px
    linkStyle 1 stroke:#dc2626,stroke-width:2px
    linkStyle 2 stroke:#d97706,stroke-width:2px,stroke-dasharray:5 5
    linkStyle 3 stroke:#16a34a,stroke-width:2px
```

### 03 – Build
The implementation of a plan in an intelligent way. It can take just 2 things: A verification report (from `/verify`) or plan. The way to work is using Test Driven Development as strategy. A plan can break down the job chunk into small tasks, this is when the result of this stage becomes a Sum that needs to be resolved. Sequential or in parallel the task are executed reading the slice of the plan it belongs and when all the tasks are done then it is ready to review.

```math
\sum_{n=1}^{N} i(j(k(x)), n)
\qquad \text{where } i \text{ is build stage}
```

#### Paths based on input

When `verification-report.md` is taken we run over a one-shot execution. But if a plan is taken instead the plan, it is followed as it mention.

### 02 – Plan
Decompose specs into small, verifiable tasks with acceptance criteria and dependency ordering[1]. It follows parallelism when is possible but not chasing it.

The plan takes the spec as correct and complete: it breaks the decisions into tasks and never goes back to the spec. It is the `wandr:plan` skill of the local plugin. No code is written during planning.

#### Contract

- **Input**: `.jobs/<n>-<slug>/spec.md` with status `ready`. Any other status: Plan refuses, reports it and writes nothing.
- **Output**: `.jobs/<n>-<slug>/plan.md` (the guide) and `.jobs/<n>-<slug>/todo.md` (the checklist Build ticks).
- Out of scope: branches and worktrees. Plan doesn't create them.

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
- `Closes:` is intent. Whether an AC is actually met is decided after Build, against the spec and the issue, never in the plan.

#### Gaps in the spec

The spec is never reopened, never improved, never sent back. Every gap is resolved inside the plan, by its kind[3]:

| Gap | What Plan does |
| --- | --- |
| A *how* (technical, structure, sequencing) | Decides it in **Plan decisions** (P1, P2…), with its trade-off. Marked **ADR candidate** when its value outlives the job |
| Can't be known without trying | A time-boxed **spike** as the first task, with a default if it doesn't conclude |
| A *what* (product, behavior) | Picks the most conservative reading that satisfies the ACs, records it in **Assumptions** and adds a warning to the inbox |

Anything that contradicts or misaligns with the spec is never fixed here: it's a warning in the [inbox](#inbox), and the plan goes on.

#### Process

1. **Explore.** A subagent explores only what the plan needs: the touch points, the existing seams, and **prefactor opportunities**: behavior-preserving refactors that make the change easy before making the easy change[2]. E.g. extract a function the feature will reuse, or introduce the seam the spec's test needs.
2. **Draft.** Fill the template and write `todo.md`. Order the tasks by:
   1. Prefactors and spikes first.
   2. Dependencies satisfied.
   3. Riskiest first (fail fast)[1].
   4. Every task leaves the system green.
3. **Mark parallelism, don't chase it.** Each task declares `Blocked by`. Two tasks can run in parallel when neither blocks the other and they share no files. Always sequential: migrations, shared state, and shared contracts (define the contract first, then parallelize)[1]. Whether to actually run them in parallel is Build's call.
4. **Self-check.** Before asking for approval:
   - Full coverage: every AC, edge case and decision of the spec appears in some `Closes:`.
   - Every task points to the spec, or is a prefactor or a spike.
   - No task exceeds one context or has an "and" in its title.
   - `Blocked by` is acyclic, and parallel tasks share no files.
   - No AC restated, no line numbers or function bodies.
   - Every assumption is linked to its inbox entry.
   - No "N/A" sections.
5. **Approve.** The human reviews, especially Assumptions, Plan decisions and the inbox warnings, and approves explicitly in chat. Changes requested here are to the plan (order, split), never to the spec. Only then the status becomes `ready`.
6. **Stop.** Name the next step, `/build`, and end the turn. Plan and build never run in the same turn.

#### Status

| Status | Next action for the human |
| --- | --- |
| `drafting` | Nothing: the agent is exploring or writing |
| `needs-approval` | Read it (Assumptions, Plan decisions, warnings first), then approve or request changes |
| `ready` | Run `/build` |

There is no `needs-answers`: Plan doesn't ask, it assumes and records.

**Re-entry.** When `plan.md` already exists, `/plan` resumes from its status: `drafting` continues, `needs-approval` applies the requested changes (and regenerates `todo.md`), `ready` is reported and left as it is. If the human edited the plan by hand, the self-check runs again. Plan never overwrites a `todo.md` with ticked boxes[1].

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
- Done when: current tests green, no behavior change

### T2 · Login returns a session
- Closes: AC1, D1
- Blocked by: T1
- Proof: `api` e2e seam
- Files likely touched: `apps/api/src/auth/`, `apps/api/src/routes/login`

### T3 · Expired session → 401
- Closes: AC2, E1
- Blocked by: T2
- Proof: `api` e2e seam

### T4 · Login rate limit
- Closes: AC3, D2, E2
- Blocked by: T1
- Proof: `auth` unit seam

## Coverage
AC1→T2 · AC2→T3 · AC3→T4 · E1→T3 · E2→T4 · D1→T2 · D2→T4
```

#### To-do

`todo.md` is a separate file, a flat checklist with one line per task and nothing else (no times, no metadata)[1]:

```markdown
- [x] T1 · Prefactor: extract `requireSession` from the login handler
- [x] T2 · Login returns a session
- [ ] T3 · Expired session → 401
- [ ] T4 · Login rate limit
```

Plan writes it with every box unticked. Build ticks a box when its task is done, and resumes from the first unticked task whose blockers are ticked. Once the plan is `ready`, `plan.md` is read-only: `todo.md` is the only thing that moves.

#### Inbox

`.jobs/<n>-<slug>/inbox.md` collects what has to be looked at outside the flow: what contradicts the spec, what was left weak, what should become new work. It never blocks a stage. The human triages it and decides what becomes a new issue.

It is append-only. Each entry:

```markdown
### 1 · contradiction · open
- From: #42 / plan
- What: AC3 says "lock the account" but D2 only rate-limits the endpoint.
- Meanwhile: A1, rate-limit per email.
```

- **Type**: `contradiction` (clashes with the spec), `weak-spot` (left weak), `follow-up` (new work).
- **Status**: `open`, `promoted → #M`, `discarded`.

When Plan writes to the inbox, the approval request says so ("2 warnings sent to the inbox").

#### Not in scope (deliberately left out)
Per-task acceptance criteria (the issue's ACs are the oracle), size estimates per task (the one-context limit already filters), human checkpoints during Build, and GitHub sub-issues per task.

### 01 – Spec
The idea is "Measure twice, cut once". Issue tolds the intent and the acceptance criteria and we refine the intent here. As analogy we measure twice when it explores the repo to understand the current state of the codebase[2] before start coding any.

A structured spec is written before any code: what we build, how we decided to build it, and how we know it's done[1]. It is the `wandr:spec` skill of the local plugin.

#### Contract

- **Input**: exactly one Feature issue `#N`. No epics, no loose ideas.
- **Output**: `.jobs/<n>-<slug>/spec.md`, where `<n>` is the issue number and `<slug>` its title in kebab case.
- `.jobs/<n>-<slug>/` is the job folder shared by every stage (`spec.md`, `plan.md`, `todo.md`, `inbox.md`, `verification-report.md`, …). `.jobs/` is in `.gitignore`: it never reaches GitHub.
- Out of scope: branches and worktrees. Spec doesn't create them.

#### Two sources of truth

| Artifact | Owns |
| --- | --- |
| Issue | The *what* and *why*: intent, acceptance criteria, out of scope |
| Spec | The *how it was decided*: decisions, assumptions, edge cases, test seams |

- The spec cites the issue's ACs by number (AC1, AC2…) and never restates them. No user stories: the issue's ACs already play that role.
- The spec may add ACs only when the human approves them in chat. They continue the issue's numbering and are marked "added by spec". The issue is never edited.

#### Process

1. **Explore.** A subagent reads the code, `docs/`, `knowledge/standards/`, `docs/decisions/` and earlier specs, so only *decisions* reach the human, never facts the repo already answers. Use the vocabulary of `docs/` and respect the ADRs in the area. The exploration leaves no evidence section in the spec.
2. **Gate the issue.** Stop with a status, without writing the rest of the spec, when:
   - the issue has no checkable ACs or its intent is ambiguous → `insufficient-issue`, with one line on what's missing and no proposed fix;
   - the issue bundles capabilities that are testable on their own, or exceeds half a day → `needs-split`, with the proposed split and a short to-do for the human (create the sub-issues, delete `.jobs/<n>-<slug>/`, run `/spec` on each sub-issue). The human does the split; spec never deletes anything.
3. **Draft.** Fill the template. Choose reasonable defaults and record them in Assumptions instead of asking about each one. Mark inline `[NEEDS CLARIFICATION]`[3] only where scope, security, privacy or UX hinge on the answer.
4. **Clarify.** Resolve the markers with the human in rounds, each question with a recommended answer. Log every answer in Clarifications (Q → A) and write it into the section it affects.
5. **Self-check.** Before asking for approval: no AC restated from the issue, every AC and edge case mapped to a seam, no open markers, no "N/A" sections, the vocabulary of `docs/`.
6. **Approve.** The human approves explicitly in chat ("aprobado"). Only then the status becomes `ready`.
7. **Stop.** Name the next step, `/plan`, and end the turn. Spec and plan never run in the same turn.

#### Status

The status answers one question at a glance, without asking Claude or rereading the spec: *what does the human need to do next?*

| Status | Next action for the human |
| --- | --- |
| `drafting` | Nothing: the agent is exploring or writing (visible if the turn is cut) |
| `insufficient-issue` | Fix the issue (the one line says what's missing) |
| `needs-split` | Split the issue and follow the spec's to-do |
| `needs-answers` | Answer the `[NEEDS CLARIFICATION]` questions |
| `needs-approval` | Read it, then approve or request changes |
| `ready` | Run `/plan` |

Open questions always win: a spec with markers is `needs-answers`, never `needs-approval`.

**Re-entry.** When `spec.md` already exists, `/spec` resumes from its status: `drafting` continues, `needs-answers` takes the answers, `needs-approval` applies the requested changes. `ready`, `needs-split` and `insufficient-issue` are reported and left as they are. If the human edited the spec by hand, the self-check runs again before asking for approval.

#### Template

The template lives in the skill folder (`template.md`) and is the same every time. Sections that don't apply are deleted, never filled with "N/A", so a trivial issue gets a mini spec scaled to its size and avoids over-specifying[4]; the stage itself is never skipped.

| # | Section | Required | Content |
| --- | --- | --- | --- |
| 1 | Header | Yes | `Status: … · Issue: [moralesbang/wandr#N](…)` |
| 2 | Decisions | Yes | D1, D2…: contracts, schema, error bodies, behavior. Each with its trade-off when there was one, and marked **ADR candidate** when its value outlives the job |
| 3 | Assumptions | Yes | The defaults the agent chose, for the human to correct |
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
- Once the job ends, the spec is frozen. A later change to the feature is a new issue with its own spec.

#### Not in scope (deliberately left out)
Separate success criteria (the issue's ACs are the oracle), EARS or Gherkin notation, Always/Ask/Never agent boundaries (they belong to Build or `CLAUDE.md`), an Alternatives section (the trade-off goes inside each decision), and a key-examples section (examples live in edge cases and tests).

## Cross-stage notes
Commitments the definition of the other stages must honor.

- **`.jobs/` doesn't survive the job.** It isn't pushed, so the spec dies with the job. Every decision the spec or the plan marks **ADR candidate** must be promoted to `docs/decisions/` by a later stage (Review or Ship); Spec only marks them. Which stage owns the promotion is decided when those stages are defined.
- **Every stage reads and writes the same job folder**, `.jobs/<n>-<slug>/`.
- **Build only reads `plan.md`** and only ticks `todo.md`. What it finds out of scope, or that the plan didn't foresee, goes to the inbox ("noticed but not touching"[1]), never into the plan.
- **Any stage may write to the inbox.** A job folder isn't deleted while its inbox has `open` entries.
- **`Closes:` is intent.** Whether an AC is met is decided against the spec and the issue after Build, not by Plan or Build.

## References
[1] https://github.com/addyosmani/agent-skills
[2] https://github.com/mattpocock/skills
[3] https://github.com/github/spec-kit
[4] https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html
[5] https://basecamp.com/shapeup/1.5-chapter-06
