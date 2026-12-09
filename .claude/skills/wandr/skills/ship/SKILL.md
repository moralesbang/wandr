---
name: ship
description: Open the verified job's pull request and see it through CI and review, never merging. Run as /wandr:ship in the job's worktree.
disable-model-invocation: true
---

Ship delivers the work Verify judged as a draft pull request, takes it through CI to *ready for review*, and handles the human's technical review comments. It never merges: the merge is always the human's, so never call `mcp__ccd_pr__set_auto_merge` or `gh pr merge`. Ship writes no artifact; the pull request is its record. Its review is the human's: Build already reviewed the code and Verify judged it. The job's layout, the stage conventions and the inbox format are in `.claude/skills/wandr/reference/job.md`.

Run from the job's worktree. A headless run (`claude -p`) has nobody to watch the pull request with: the human's message is the text that follows `/wandr:ship` in the prompt, and a run that stops on `needs-you` ends its reply with the decision it needs as one question. Commit only through `wandr:commit-name`, passing the job's worktree path. Nothing Ship writes to GitHub (title, body, replies) carries an attribution line.

1. **Locate.** Run `python3 .claude/skills/wandr/scripts/job.py`, then:

   ```bash
   python3 .claude/skills/wandr/skills/ship/scripts/ship.py check <job-folder>
   ```

   Done when both end on `ok`: you hold the job folder, the issue number, the branch from `job.json`, the `base` that `check` printed (written `<base>` below) and, when it printed one, the `pr`. On `refused:`, report the line and stop; nothing was written.

2. **Route.** With a `pr`, read it with `gh pr view <pr> --json number,url,state,isDraft`. With none, look for one a cut turn left unrecorded: `gh pr list --head <branch> --state all --json number,url,state,isDraft`. When it finds one, record it (step 5) before going on. Then:

   | The pull request | Go to |
   | --- | --- |
   | none | 3 |
   | open (draft or ready for review) | 6 |
   | merged | report it and the next steps: `/wandr:retro <n>`, `/wandr:inbox <n>`, then `/wandr:teardown <n> --merged`; stop |
   | closed, not merged | report it and stop: reopening it, or closing the job with `/wandr:teardown <n> --abandoned`, is the human's call |

   Done when the state sends you to a step.

3. **Rebase.** Run `git fetch origin <base>`, then `git rebase origin/<base>` (never the local `<base>`, which may be stale). On a conflict, resolve it and run the tests of the files it touched: green, continue the rebase and append a `weak-spot` to the inbox naming the files; red, `git rebase --abort`, report `needs-you` with what clashed, and stop. Then:

   ```bash
   python3 .claude/skills/wandr/skills/ship/scripts/ship.py adrs <job-folder>
   ```

   It renames each ADR the branch adds whose number `origin/<base>` already took, and stages the renames and the references it fixed. With `clashes:` above 0, commit them through `wandr:commit-name` (issue, and why: the number clashed with `<base>`), as `docs(adr): …`. Done when the branch sits on `origin/<base>`, `adrs` ended on `ok` and its renames are committed.

4. **Open.** Write the title and the body by `template.md` (in this skill's folder) and the `pr` skill's guidance for each section. Check them:

   ```bash
   python3 .claude/skills/wandr/skills/commit-name/scripts/commit.py check <<'EOF'
   <title>
   EOF
   python3 .claude/skills/wandr/skills/ship/scripts/ship.py body <n> <<'EOF'
   <body>
   EOF
   ```

   Fix every `fail:` and rerun. Then `git push -u --force-with-lease origin <branch>` (a cut turn may have pushed before the rebase; with no pull request, the history isn't shared yet) and `gh pr create --draft --base <base> --head <branch> --title <title> --body-file -` with the body on stdin. Done when both checks ended on `ok` and you hold the pull request's URL and number.

5. **Record.** Run `python3 .claude/skills/wandr/skills/ship/scripts/ship.py record <job-folder> <pr>`. Done when it ends on `ok`.

6. **Watch.** Read `mcp__ccd_pr__get_status`; when it doesn't report this pull request, bind it with `mcp__ccd_pr__bind_pr` (its URL). Then turn on Auto-fix with `mcp__ccd_pr__set_monitor` (`auto_fix: true`, the URL), which wakes this session on a red CI, a conflict or a review comment. Outside the desktop app, or when either call is refused, ask the human to type `/steward` in this session instead. In a headless run, skip this step: there is no session to wake, and whoever runs it starts `/wandr:ship` again on a red CI, a conflict or a review comment. Done when Auto-fix is on, the human was asked for `/steward`, or the run is headless.

7. **Ready.** An ADR number can clash with `<base>` after the pull request opens, and git never flags it. So first run `git fetch origin <base>` and `python3 .claude/skills/wandr/skills/ship/scripts/ship.py adrs <job-folder>`; with `clashes:` above 0, commit the renames as in step 3 and `git push`. Then read the pull request with `mcp__ccd_pr__get_status` (outside the app: `gh pr checks <pr>` and `gh pr view <pr> --comments`, each read once). Never wait on CI with a loop, `gh pr checks --watch`, a wakeup or `/loop`.

   | The pull request | What you do |
   | --- | --- |
   | a check red, a conflict, or review comments with no outcome yet | go to 8 |
   | every check green | when still a draft, `gh pr ready <pr>`; tell the human it waits for their review; go to 9 |
   | still running | tell the human the pull request stays a draft until CI is green, and to run `/wandr:ship` again then (Auto-fix wakes this session first if a check fails); go to 9 |

   Done when the pull request is ready for review, or the human knows why it is still a draft.

8. **Fix.** On every wake-up (a red CI, a conflict, review comments) and on every route here, dispatch one subagent with `model: sonnet` per failure, or per batch of comments, **without a `name`** (a named subagent joins the agent team). Give it only the failure's log or the comments, and the diff `origin/<base>...HEAD`; it fixes with general knowledge (neither `tdd` nor `diagnosing-bugs` is required) and commits through `wandr:commit-name`, passing the job's worktree path. Then push:

   - fix commits: `git push`;
   - a conflict with `<base>`: `git fetch origin <base>` and merge `origin/<base>` into the branch (a merge keeps git's default message), then `git push`; step 7 then renumbers any ADR the merge made clash. Never rebase once the pull request exists: its history is shared.

   Each review comment ends in exactly one outcome, replied in its thread with the shape in `template.md`:

   - **fixed** in a commit;
   - **answered**, when it asks rather than requests a change;
   - **follow-up**, when it would open scope or reopen the spec: answered, appended to the inbox as a `follow-up`, never implemented.

   When the subagent can't solve it, report `needs-you` with what it tried, and stop. Done when every failure is fixed or reported, and every comment has its outcome; then go to 7.

9. **Stop.** End the turn naming what is next: the human reviews the pull request (or waits for CI, as step 7 said). Ship never merges; once the human has merged, `/wandr:retro <n>`, `/wandr:inbox <n>` and `/wandr:teardown <n> --merged` close the job, in that order (the factory runs them on its own).
