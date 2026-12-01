---
name: preship
description: Gate between /review and Claude Code's /ship. Audits security and test coverage, gives a GO or NO-GO, and on GO closes out the spec.
disable-model-invocation: true
---

# Preship

The gate before `/ship`, Claude Code's built-in. `/ship` commits, pushes, opens the pull request, runs its own `/code-review`, and watches CI until the merge. This skill covers what it leaves out: a security and test-coverage audit, the GO/NO-GO verdict, and the spec closeout. Only a line the user types can start `/ship`, so this skill ends by handing them that line.

## 1. Scope the change

Run `git fetch origin main`. The change is `git diff origin/main...HEAD` plus anything uncommitted. Take the issue number `#N` from the branch's commits (`docs(#N): …`, `test(#N): …`) and read the issue with `gh issue view N --json title,body`. The issue holds the acceptance criteria. The spec is the `spec/SPEC-*.md` whose `Status:` line links that issue.

**Done when** you have named the diff range, the issue with its acceptance criteria, and the spec path, or recorded that the change has no spec. With no spec, the closeout is skipped.

## 2. Audit in parallel

Dispatch `agent-skills:security-auditor` and `agent-skills:test-engineer` as two Agent calls in one message. Give each the diff range, the issue body, and the spec path. These agents come from the agent-skills plugin, which has to be enabled in the session. Give `test-engineer` this task: map every acceptance criterion in the issue and every task in `tasks/todo.md` to a test that proves it.

Leave out `code-reviewer`: `/review` already covered it, and `/ship` runs `/code-review`.

**Done when** both reports are back.

## 3. Check directly

For each area the diff touches, write one pass/fail line:

- **`apps/web`**: on the changed components, check keyboard reach, visible focus, labelled controls, and text contrast of at least 4.5:1.
- **`apps/api/drizzle` or `apps/api/src/db/schema.ts`**: the migration is committed, and with `bun run services` running, `bun run --cwd apps/api db:migrate:test` applies it.
- **The plan**: every task in `tasks/todo.md` is done in code and tests, even if its box is still unchecked.
- **Decisions**: every decision taken during the build is recorded in the spec's Decisions section or in `docs/decisions/`.

**Done when** every touched area has its line.

## 4. Verdict

These are **blockers**:

- a Critical or High finding from `security-auditor`
- an acceptance criterion with no test
- an unfinished task
- a failed check from step 3

Any blocker makes the verdict NO-GO. It becomes GO only if the user accepts that specific risk in chat.

```markdown
## Ship decision: GO | NO-GO

### Blockers
- [source: finding + file:line]

### Recommended fixes
- [source: finding + file:line]

### Accepted risks
- [risk + mitigation]

### Rollback
- Revert the merge commit on main: `git revert -m 1 <merge-sha>`.
- [When a migration ships: a revert leaves the applied migration in place. Name the follow-up migration that undoes it.]
```

On NO-GO, stop after the verdict. The user fixes the blockers and runs `/preship` again.

## 5. Closeout (GO with a spec)

Follow the repo's convention, as two commits that stage only these files:

1. Tick every box in `tasks/plan.md` and `tasks/todo.md`, then commit `docs(#N): tick the finished tasks`.
2. Delete `tasks/plan.md` and `tasks/todo.md`, and change the spec's `Status:` to `implemented`. Commit `docs(#N): drop the finished plan, mark the spec implemented`.

**Done when** both commits exist.

## 6. Hand off

`/ship` needs committed work because the repository is public. If `git status --porcelain` lists anything, ask the user what to do with it.

**Done when** `git status --porcelain` prints nothing. Then print the verdict and end with this line:

> GO. Type `/ship` to push, open the pull request, and watch it until the merge.

`/ship` here always means Claude Code's built-in. agent-skills' ship command is `/agent-skills:ship`, and this flow doesn't use it.
