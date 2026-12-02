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

### 03 – Verify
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

## Some notes for me

- Agents can do amazing things with proper guidance. However, they're often missing important context, can't easily absorb your organization's expertise, and don't automatically learn from repeated tasks.

## References
[1] https://github.com/addyosmani/agent-skills
[2] https://github.com/mattpocock/skills
