---
name: inbox
description: Resolve every open entry of a merged job's inbox (retro candidates included) into a discard, a comment on the open issue it duplicates, or a new issue, and write the job's closing summary. Run as /wandr:inbox <n>, after /wandr:retro and before /wandr:teardown.
disable-model-invocation: true
argument-hint: "<issue-number>"
---

Inbox empties the job's `inbox.md` before teardown closes the job: no entry stays `open`. You decide what each entry is; the script does everything on GitHub and in the job folder, and refuses a decision that breaks the contract. The inbox format is in `.claude/skills/wandr/reference/job.md`.

`$ARGUMENTS` is the issue number; missing it, ask for it. The script resolves the main checkout itself. A headless run (`claude -p`) gets the human's words, when there are any, after the command in the prompt: they override your decision for the entries they name.

1. **Read.** Run:

   ```bash
   python3 .claude/skills/wandr/skills/inbox/scripts/inbox.py list <n>
   ```

   Done when it ends on `ok`, holding the open entries (each with the `column` a new issue would land in) and the repository's open issues. On `refused:` or `failed:`, report the line and stop. With no open entry, go to 3 with an empty list.

2. **Decide.** Each open entry gets exactly one decision:

   | The entry | Decision |
   | --- | --- |
   | already resolved on the merged branch, or obsolete (the code or doc it names is gone, the pull request answered it) | `discard`, with `why`: what resolved it, checked in the code or the pull request |
   | covered by an open issue | `duplicate`, with that `issue`: the script comments the entry on it |
   | a `contradiction` or `weak-spot` still true | `issue`: it lands in Todo |
   | a `follow-up` | `issue`: it lands in Backlog |

   - **Check before you discard.** An entry is resolved only when the merged code or the pull request shows it (`git log origin/<base>`, `gh pr view <pr> --comments`, reading the file it names); "probably fixed" is an `issue`.
   - **Dedupe against the open issues** by what they ask, not by wording: read a candidate with `gh issue view <m>` before you call it a duplicate. Two open entries asking the same thing both get `issue` with the same `title`: the script opens it once and promotes both to it.
   - **A new issue** stands on its own for someone who never saw the job: a `title` in the repository's style (`[Web] …`, `[API] …`, `fix(api): …`), and a `body` with the problem, where it shows (files, lines), and what "done" looks like. Pick its `type`: `Bug` for broken behavior, `Feature` for new user-facing work, `Task` otherwise. The script adds where the entry came from.

   Done when every open entry has one decision.

3. **Apply.** Run, with the decisions as a JSON list on stdin (the shapes are in the script's docstring):

   ```bash
   python3 .claude/skills/wandr/skills/inbox/scripts/inbox.py apply <n> <<'EOF'
   [{"entry": 1, "action": "discard", "why": "…"}, {"entry": 2, "action": "issue", "title": "…", "body": "…", "type": "Task"}]
   EOF
   ```

   Done when it ends on `ok`. On `refused:`, fix the decision it names and apply again: nothing was written. On `failed:`, apply the same list again: the entries already resolved are skipped and an issue already opened is reused.

4. **Stop.** Report the `report:` file's content, which is the summary the human gets, and end the turn. The next command is `/wandr:teardown <n> --merged`.

Never edit `inbox.md` or `inbox-report.md` by hand, never close or edit an existing issue, and never touch the pull request.
