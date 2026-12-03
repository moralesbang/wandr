<!--
Ship's fixed shapes: the pull request's title and body, and the reply to a review comment.
Copy the part you need, fill it and delete every comment.
-->

## Title

<!-- One Conventional Commits header, with commit-name's types: `<type>(<scope>): <subject>`, at most 72 characters.
The type is the branch's (`feat/42-…` → `feat`); the subject says what the change does for its users, not the issue's title as is.
Check it with commit-name's script (step 4 of SKILL.md). Example: -->

feat(auth): lock the account after failed sign-ins

## Body

<!-- The sections of the `pr` skill, filled by its guidance: the smallest view that makes the change clear,
before/after evidence (the tests Build added are the usual evidence), the door and the blast radius.
Then `Closes #N` as the last line. Never the verification report, never an attribution line. -->

## Summary

<diagram, diff-sketch, or tree>

## Evidence

- **Before:** <failing test run or output>
  **After:** <passing test run or output>

## Merge Danger

**Door:** <one-way | two-way>

**Blast Radius:** <one word>

Closes #N

## Reply to a review comment

<!-- Every comment ends in exactly one of these three, as a reply in its own thread. -->

- Fixed in <short sha>: <one line on what changed>.
- <the answer, when the comment asks rather than requests a change>.
- Out of this pull request's scope: <one line on why>. Noted as a follow-up for triage.
