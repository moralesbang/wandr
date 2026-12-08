#!/usr/bin/env python3
"""Pick the next issue to take from the GitHub backlog.

Usage:
  triage.py pick    Walk the backlog in order and print the next issue, the alternative and what was skipped.

The backlog order: open milestones by due date, then each milestone's epics (open issues with
sub-issues) by number, then each epic's open sub-issues in their native order. An issue's native
status decides it: Todo or no status is a candidate, In progress and In review are taken, Backlog
is out of scope. A candidate with an open blocked-by issue is skipped.

Prints lines of the form:
  next: <n> <title>
  next-epic: <epic> <title> (<milestone>)
  next-pending: no type | no status
  alternative: <n> <title>
  alternative-epic: ...
  alternative-pending: ...
  skipped: <n> <title> — in progress | in review | blocked by #<m>
then `ok` as the last line. `next: none` when no issue is left to take. Prints `fail: <reason>`
and exits 1 when GitHub cannot be read or a page is cut short.
"""

import json
import subprocess
import sys

QUERY = """
query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    milestones(first: 10, states: OPEN) {
      pageInfo { hasNextPage }
      nodes {
        title
        dueOn
        issues(first: 50, states: OPEN) {
          pageInfo { hasNextPage }
          nodes {
            number
            title
            subIssues(first: 30) {
              pageInfo { hasNextPage }
              nodes {
                number
                title
                state
                status { name }
                issueType { name }
                blockedBy(first: 10) { nodes { number state } }
              }
            }
          }
        }
      }
    }
  }
}
"""

TAKEN = {"in progress": "in progress", "in review": "in review"}
OUT_OF_SCOPE = "backlog"
NO_DUE_DATE = "9999"


def fail(message):
    print(f"fail: {message}")
    sys.exit(1)


def gh(*args):
    result = subprocess.run(("gh", *args), capture_output=True, text=True)
    if result.returncode != 0:
        fail(f"gh {args[0]}: {result.stderr.strip() or result.stdout.strip()}")
    return json.loads(result.stdout)


def read_milestones():
    repo = gh("repo", "view", "--json", "owner,name")
    data = gh("api", "graphql", "-f", f"query={QUERY}", "-f", f"owner={repo['owner']['login']}", "-f", f"name={repo['name']}")
    milestones = data["data"]["repository"]["milestones"]
    if milestones["pageInfo"]["hasNextPage"]:
        fail("more than 10 open milestones")
    return milestones["nodes"]


def walk(milestones):
    """Yield (milestone, epic, sub-issue) for every open sub-issue, in backlog order."""
    for milestone in sorted(milestones, key=lambda m: (m["dueOn"] or NO_DUE_DATE, m["title"])):
        if milestone["issues"]["pageInfo"]["hasNextPage"]:
            fail(f"more than 50 open issues in {milestone['title']}")
        epics = sorted((i for i in milestone["issues"]["nodes"] if i["subIssues"]["nodes"]), key=lambda i: i["number"])
        for epic in epics:
            if epic["subIssues"]["pageInfo"]["hasNextPage"]:
                fail(f"more than 30 sub-issues in #{epic['number']}")
            for issue in epic["subIssues"]["nodes"]:
                if issue["state"] == "OPEN":
                    yield milestone, epic, issue


def verdict(issue):
    """Return ('candidate', None), ('skipped', reason) or ('ignored', None)."""
    status = (issue["status"] or {}).get("name", "").lower()
    if status == OUT_OF_SCOPE:
        return "ignored", None
    if status in TAKEN:
        return "skipped", TAKEN[status]
    blockers = [b["number"] for b in issue["blockedBy"]["nodes"] if b["state"] == "OPEN"]
    if blockers:
        return "skipped", "blocked by " + ", ".join(f"#{n}" for n in blockers)
    return "candidate", None


def pending(issue):
    gaps = []
    if not issue["status"]:
        gaps.append("no status")
    if not issue["issueType"]:
        gaps.append("no type")
    return gaps


def pick(milestones):
    """Return (picks, skipped): up to two candidates in order, and what was skipped before the first."""
    picks, skipped = [], []
    for milestone, epic, issue in walk(milestones):
        kind, reason = verdict(issue)
        if kind == "candidate":
            picks.append((milestone, epic, issue))
            if len(picks) == 2:
                break
        elif kind == "skipped" and not picks:
            skipped.append((issue, reason))
    return picks, skipped


def report(picks, skipped):
    lines = []
    for role, entry in zip(("next", "alternative"), picks + [None, None]):
        if entry is None:
            lines.append(f"{role}: none")
            continue
        milestone, epic, issue = entry
        lines.append(f"{role}: {issue['number']} {issue['title']}")
        lines.append(f"{role}-epic: {epic['number']} {epic['title']} ({milestone['title']})")
        lines.extend(f"{role}-pending: {gap}" for gap in pending(issue))
    lines.extend(f"skipped: {issue['number']} {issue['title']} — {reason}" for issue, reason in skipped)
    lines.append("ok")
    return "\n".join(lines)


def main():
    if sys.argv[1:] != ["pick"]:
        print(__doc__)
        sys.exit(2)
    print(report(*pick(read_milestones())))


if __name__ == "__main__":
    main()
