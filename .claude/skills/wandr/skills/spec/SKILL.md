---
name: spec
description: Write the job's spec from its issue and take it to approval. Run as /wandr:spec in the job's worktree.
disable-model-invocation: true
---

Spec measures twice before Build cuts: it turns the issue into the *decisions* behind it (contracts, behavior, edge cases, test seams) so only choices reach the human, never facts the repo already answers. The issue owns the *what* and *why*: cite its ACs by number (AC1, AC2…), never restate them, never edit the issue. The job's layout, the status line and the stage conventions are in `.claude/skills/wandr/reference/job.md`.

Run from the job's worktree.

The human's message is what they write in chat, or the text that follows `/wandr:spec` in the prompt. A headless run (`claude -p`) is a fresh session for every answer, so the answers and the approval arrive there, with nobody to ask.

1. **Locate.** Run:

   ```bash
   python3 .claude/skills/wandr/scripts/job.py
   ```

   Done when it ends on `ok`: you hold the job folder and the issue number. On `refused:`, report the line and stop.

2. **Route.** With no `spec.md` in the job folder, go to step 3. Otherwise resume from its status:

   | Status | Go to |
   | --- | --- |
   | `drafting` | 3 |
   | `insufficient-issue` | 3, against the issue as it is now |
   | `needs-answers` | 6 |
   | `needs-approval` | 8 when the human's message approves; otherwise apply the requested changes, then 7 |
   | `ready`, `needs-split` | report the status and its next action, and stop |

3. **Explore.** Set the status line to `drafting`, creating `spec.md` with only that line if it doesn't exist (a resumed draft keeps what it has). Read the issue with `gh issue view <n> --json title,body,state,labels,comments`. Then dispatch an `Explore` subagent with `model: sonnet`, the issue and this brief: read the code the issue touches, `docs/`, `knowledge/standards/` and `docs/adr/`, and return

   - **Current state** of the area: modules, contracts and behavior as they are;
   - **Vocabulary**: the terms `docs/` uses for these concepts;
   - **Constraints**: the ADRs and standards that bind the area;
   - **Seams**: the existing test seams that could prove the ACs;
   - **Open questions**: what the repo can't answer.

   Done when you hold all five. The findings feed the draft; they never become a section of the spec.

4. **Gate.** Stop here, writing only the status line plus the lines below, when:

   - the issue has no checkable ACs, or its intent is ambiguous → `insufficient-issue`, and one line on what is missing. Propose no fix.
   - the issue bundles capabilities testable on their own → `needs-split`, the proposed split, and this to-do for the human: create the sub-issues, run `/wandr:teardown <n> --abandoned` on this job, run `/wandr:start` on each sub-issue.

   Done when you have stopped with one of those statuses, or the issue passed.

5. **Draft.** Fill `template.md` (in this skill's folder) into `spec.md`. Choose reasonable defaults and record them in Assumptions instead of asking. Mark `[NEEDS CLARIFICATION: <question>]` inline only where scope, security, privacy or UX hinge on the answer. Use the vocabulary of `docs/` and respect the ADRs in the area. Done when every AC and every edge case has a seam in Testing decisions.

6. **Clarify.** With markers open, set the status to `needs-answers`. Take the answers the human's message gives to open markers. For the markers left, ask with `AskUserQuestion`: up to 4 questions a round, most consequential first, the recommended answer as the first option. When nobody can answer (`AskUserQuestion` is unavailable or gets no reply, as in a headless run), keep the markers and the status, end your reply with the round's questions, numbered, each with its recommended answer, and end the turn. Log each answer in Clarifications (Q → A) and write it into the section it affects, replacing the marker. A new AC is added only when the human approves it here, under Added acceptance criteria. Done when no marker is left, or the turn ended on the round's questions.

7. **Self-check.** Before every request for approval, including after hand edits:

   - no AC restated from the issue;
   - every AC and edge case mapped to a seam;
   - no open marker;
   - no "N/A" section;
   - the vocabulary of `docs/`.

   Fix what fails. Then set the status to `needs-approval`, show the human the decisions, the ADR candidates and the assumptions, and end the turn. Done when all five hold.

8. **Approve.** Only an explicit approval in the human's message ("aprobado") counts. Write each ADR candidate the human didn't exclude with the `wandr:adr` skill in the worktree; it commits each one. Then, last, set the status to `ready`, so a cut turn never leaves `ready` with ADRs missing. `spec.md` lives in the job folder and is never committed. Done when every approved candidate is committed and the status is `ready`.

9. **Stop.** End the turn naming the next step: `/wandr:plan`.
