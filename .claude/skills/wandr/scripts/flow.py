#!/usr/bin/env python3
"""Report the next Wandr stage from a job's artifacts.

Usage: flow.py next [issue]

With no issue, select the job for the current branch or the only open job.
The script never runs a stage or changes a job.
"""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True


def git(*args):
    result = subprocess.run(["git", *args], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or "not inside a git checkout")
    return result.stdout.strip()


def root():
    return Path(git("rev-parse", "--path-format=absolute", "--git-common-dir")).resolve().parent


def status(path):
    if not path.exists():
        return None
    match = re.match(r"Status:\s*([\w-]+)", path.read_text())
    if not match:
        raise RuntimeError(f"{path} has no status line")
    return match.group(1)


def jobs(base):
    return [(path.parent, json.loads(path.read_text())) for path in (base / ".jobs").glob("*/job.json")]


def infer_issue(base):
    branch = git("branch", "--show-current")
    active = [(folder, data) for folder, data in jobs(base) if not data.get("closed")]
    on_branch = [data["issue"] for _, data in active if data.get("branch") == branch]
    if len(on_branch) == 1:
        return on_branch[0]
    if len(active) == 1:
        return active[0][1]["issue"]
    raise RuntimeError("cannot identify one open job; pass its issue number")


def job_for(base, issue):
    matches = [(folder, data) for folder, data in jobs(base) if data.get("issue") == issue]
    if len(matches) > 1:
        raise RuntimeError(f"issue #{issue} has more than one job")
    return matches[0] if matches else (None, None)


def pr_state(number, cwd):
    result = subprocess.run(
        ["gh", "pr", "view", str(number), "--json", "state,isDraft"],
        cwd=cwd,
        capture_output=True,
        text=True,
    )
    if result.returncode:
        raise RuntimeError(f"cannot read PR #{number}: {result.stderr.strip()}")
    return json.loads(result.stdout)


def next_step(base, issue):
    folder, data = job_for(base, issue)
    if folder is None:
        return "stage", "start", base
    if data.get("closed"):
        return "done", f"job closed ({data.get('outcome', 'unknown')})", folder
    worktree = Path(data["worktree"])
    if not worktree.is_dir():
        raise RuntimeError(f"job worktree is missing: {worktree}")

    spec = status(folder / "spec.md")
    if spec is None or spec == "drafting":
        return "stage", "spec", worktree
    if spec in ("insufficient-issue", "needs-split", "needs-answers", "needs-approval"):
        return "gate", f"spec:{spec}", worktree
    if spec != "ready":
        raise RuntimeError(f"unknown spec status: {spec}")

    plan = status(folder / "plan.md")
    if plan is None or plan == "drafting":
        return "stage", "plan", worktree
    if plan == "needs-approval":
        return "gate", "plan:needs-approval", worktree
    if plan != "ready":
        raise RuntimeError(f"unknown plan status: {plan}")

    todo = status(folder / "todo.md")
    report = status(folder / "verification-report.md")
    if todo == "needs-you":
        return "gate", "build:needs-you", worktree
    if todo not in (None, "building", "ready"):
        raise RuntimeError(f"unknown todo status: {todo}")
    if todo != "ready":
        return "stage", "build", worktree
    if report is None or report == "verifying":
        return "stage", "verify", worktree
    if report == "fixes-needed":
        content = (folder / "todo.md").read_text()
        fixes = re.findall(r"^- \[([ x])\] F\d+ · ", content, re.M)
        if not fixes or " " in fixes:
            return "stage", "build", worktree
    elif report != "passed":
        raise RuntimeError(f"unknown verification status: {report}")

    if not data.get("pr"):
        return "stage", "ship", worktree
    pr = pr_state(data["pr"], worktree)
    if pr["state"] == "MERGED":
        return "gate", "pr:merged; run /retro and /wandr:teardown", worktree
    if pr["state"] != "OPEN":
        return "gate", f"pr:{pr['state'].lower()}", worktree
    if pr["isDraft"]:
        return "stage", "ship", worktree
    return "gate", "pr:ready-for-review", worktree


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("next",))
    parser.add_argument("issue", nargs="?", type=int)
    args = parser.parse_args()
    if args.issue is not None and args.issue < 1:
        parser.error("issue must be positive")
    try:
        base = root()
        issue = args.issue if args.issue is not None else infer_issue(base)
        kind, value, cwd = next_step(base, issue)
        print(f"issue: {issue}\n{kind}: {value}\ncwd: {cwd}")
    except (OSError, ValueError, KeyError, RuntimeError) as error:
        print(f"refused: {error}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
