---
name: triage
description: Entry point of the agent-skills flow. Surveys half-done work, open PRs and closing debt, proposes the one next job, and on the user's yes hands it off in its own worktree.
disable-model-invocation: true
---

# Triage

Triage the Wandr repo: survey its state, pick the one job that goes next, and hand it to the agent-skills flow. Triage builds nothing itself.

One rule orders everything: **close before you open**. First half-done work, then open PRs, then closing debt. A new issue comes only when all three are empty.

## On `/triage`

1. Work through [`survey.md`](survey.md) top to bottom. Every section ends on a completion criterion. Meet it before you move on.
2. Report to the user in chat, in their language, using the report shape below. Think hard about the proposal: weigh what each open item blocks, what is cheapest to close, and what the user loses if it waits.
3. End the turn on one question: **«¿Sigo con X?»**, where X is the single job you propose. Stop there. The handoff below runs only on the user's explicit yes in their next message.

### Report shape

- **Estado**: one line per finding, grouped as Half-done, PRs and Closing debt. Write "nada" for an empty group.
- **Propuesta**: the job, why it goes first, and the agent-skill that will take it.
- **Después**: the job that would follow, in one line.

## On yes: the handoff

1. **Read the job in full.** For an issue, read its body (description, acceptance criteria, out of scope, references) and its parent epic. For a PR or a half-done worktree, read its diff and its issue.
2. **Give it a worktree.** `EnterWorktree` may be a deferred tool. Load it first with `ToolSearch` (`select:EnterWorktree`). For a job that already has a worktree, enter it with `EnterWorktree` and its `path`. For a new issue, run:

   ```bash
   git fetch origin
   git worktree add .claude/worktrees/<n>-<slug> -b feat/<n>-<slug> origin/main
   ```

   Then call `EnterWorktree` with that `path`. `<slug>` is the issue title in kebab case, without the brackets of an `[API]`-style tag, cut to 40 characters. Example of the existing convention: `feat/27-ux-delete-a-route-point-with-the-keyboar`.
3. **Move the issue to In Progress** on the board. The IDs are in [`survey.md`](survey.md#board).
4. **Invoke the agent-skill** that fits the job. After that, triage is over:

   | Job | Skill |
   | --- | --- |
   | New feature issue | `agent-skills:spec-driven-development`, writing `spec/SPEC-<slug>.md` in the house format (header `Status: … · Issue: [moralesbang/wandr#N](…)`) |
   | Half-done worktree | `agent-skills:incremental-implementation`, resuming from `tasks/todo.md` or the spec |
   | Open PR needing review or fixes | `agent-skills:code-review-and-quality`, then tell the user to type `/ship`, which watches the PR until the merge |
   | Stale spec or artifact | `agent-skills:documentation-and-adrs` |
   | Epic or board out of sync | No skill: after the user's yes, run the `gh` command yourself |

Pass the skill the issue number, its acceptance criteria and the worktree path. From there the flow runs: spec, then `/build`, then `/preship`. Then the user types `/ship`, Claude Code's built-in, which opens the PR and watches it until the merge. agent-skills' own ship command is `/agent-skills:ship`, and this flow doesn't use it.

## Boundaries

- Report stale branches and worktrees. The user decides what gets deleted.
- The backlog order belongs to the user: epics E1→E8, and sub-issues in their listed order. Propose within that order.
- Wandr only: every ID and path here belongs to `moralesbang/wandr` and its project 1.
