---
name: retro
description: Run the retrospective of a merged job and put its improvement candidates in the job's inbox. Run as /wandr:retro <n>, after the merge and before /wandr:inbox.
disable-model-invocation: true
argument-hint: "<issue-number>"
---

Retro looks back at a merged job to improve the agent's **environment** for the next one (skills, docs, checks, tooling), never the product. It always runs, once per merged job: teardown refuses to close a merged job without it. Its method is the external `retro` skill; this skill points it at the job and writes its candidates where the factory acts on them: the job's inbox, which `/wandr:inbox` turns into issues. The job's layout and the inbox format are in `.claude/skills/wandr/reference/job.md`.

`$ARGUMENTS` is the issue number; missing it, ask for it. Run from the main checkout or the job's worktree. A headless run (`claude -p`) has nobody to present candidates to: they go to the inbox, never to chat only. Words after the command in the prompt are the human's, and weigh more than your own reading.

1. **Method.** Read `.claude/skills/retro/SKILL.md`: its categories (navigation, automated checks, coding standards, steering files, tool economy, no-ops, information access) and its reference on implementation versus review are how you judge. Skip its first step when the `writing-for-agents` skill is not installed. Done when you hold the categories.

2. **Sources.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/retro/scripts/retro.py sessions <n>
   ```

   Then read, for the job: its `inbox.md` (what the stages already reported, so nothing is filed twice), `verification-report.md`, the pull request with its reviews and CI (`gh pr view <pr> --comments`, `gh pr checks <pr>`), and the transcripts it listed. Transcripts are large JSON lines: grep them for errors, refusals, retries, repeated tool calls and the stage's final result; never read one whole. Dispatch one subagent per transcript when there are more than two, without a `name`, each returning its candidates. Done when you hold where the job lost time or made mistakes.

3. **Candidates.** Keep only what a change to the environment would prevent next time, at most five, ranked by severity. Drop what the inbox already says. Each one names the file to change and the change (a check over a rule, as the method says). Done when each candidate is one sentence of problem and one of change.

4. **Write.** Append each candidate to the job's `inbox.md`, numbered after its last entry:

   ```markdown
   ### 11 · weak-spot · open
   - From: #<n> / retro
   - What: <the problem, with where it showed: stage, transcript, file>
   - Meanwhile: <the change to make: file and what>
   ```

   Type `weak-spot` when the environment let a mistake through or cost time, `follow-up` for an improvement no mistake asked for. Then write `retro.md` in the job folder:

   ```markdown
   Status: done · Issue: [moralesbang/wandr#<n>](https://github.com/moralesbang/wandr/issues/<n>)

   1. high · automated checks · <one line> → inbox #11
   ```

   one numbered line per candidate, or the single line `No candidates.` Check it:

   ```bash
   python3 .claude/skills/wandr/skills/retro/scripts/retro.py check <n>
   ```

   Fix every `refused:` and rerun. Done when it ends on `ok`.

5. **Stop.** Report the candidates in a few lines and end the turn. The next command is `/wandr:inbox <n>`.

Retro changes nothing but `inbox.md` and `retro.md`: the human decides, through the issues `/wandr:inbox` files, which candidates are worth doing.
