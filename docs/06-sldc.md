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

### 01 – Spec
The idea is "Measure twice, cut once". Issue tolds the intent and the acceptance criteria and we refine the intent here. As analogy we measure twice when it explores the repo to understand the current state of the codebase[2] before start coding any.

A structured spec is written before any code: what we build, how we decided to build it, and how we know it's done[1]. It is the `wandr:spec` skill of the local plugin.

#### Contract

```math
f(\text{issue } \#N) = \texttt{.jobs/<n>-<slug>/spec.md}
```

- **Input**: exactly one Feature issue `#N`. No epics, no loose ideas.
- **Output**: `.jobs/<n>-<slug>/spec.md`, where `<n>` is the issue number and `<slug>` its title in kebab case.
- `.jobs/<n>-<slug>/` is the job folder shared by every stage (`spec.md`, `plan.md`, `verification-report.md`, …). `.jobs/` is in `.gitignore`: it never reaches GitHub.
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
| 4 | Edge cases & failures | Yes | Invalid input, concurrency, permissions, empty states… Each one maps to a test |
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
- If Build finds a change of scope, the spec is updated before the code.
- Once the job ends, the spec is frozen. A later change to the feature is a new issue with its own spec.

#### Not in scope (deliberately left out)
Separate success criteria (the issue's ACs are the oracle), EARS or Gherkin notation, Always/Ask/Never agent boundaries (they belong to Build or `CLAUDE.md`), an Alternatives section (the trade-off goes inside each decision), and a key-examples section (examples live in edge cases and tests).

## Cross-stage notes
Commitments the definition of the other stages must honor.

- **`.jobs/` doesn't survive the job.** It isn't pushed, so the spec dies with the job. Every decision the spec marks **ADR candidate** must be promoted to `docs/decisions/` by a later stage (Review or Ship); Spec only marks them. Which stage owns the promotion is decided when those stages are defined.
- **Every stage reads and writes the same job folder**, `.jobs/<n>-<slug>/`.

## References
[1] https://github.com/addyosmani/agent-skills
[2] https://github.com/mattpocock/skills
[3] https://github.com/github/spec-kit
[4] https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html
[5] https://basecamp.com/shapeup/1.5-chapter-06
