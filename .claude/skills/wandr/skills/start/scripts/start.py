#!/usr/bin/env python3
"""Set up a wandr job.

Usage:
  start.py check <issue>             Is the issue a startable Feature? Is there a job already?
  start.py create <issue> <branch>   Create the job folder, the branch, its worktree, the .jobs link and job.json.

Prints the details, then `ok` as the last line, on success. Prints `refused: <reason>` or `exists: <path>` and exits 1 otherwise.
"""

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

FEATURE_TITLE = re.compile(r"^\[(API|Web|UX|Test|Release)\] ")
FEATURE_LABEL = "enhancement"
EPIC_LABEL = "epic"
BASE = "main"


def run(*args, cwd=None):
    result = subprocess.run(args, cwd=cwd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"{' '.join(args)}: {result.stderr.strip() or result.stdout.strip()}")
    return result.stdout.strip()


def stop(kind, message):
    print(f"{kind}: {message}")
    sys.exit(1)


def main_checkout():
    common = run("git", "rev-parse", "--path-format=absolute", "--git-common-dir")
    return Path(common).parent


def existing_job(root, issue):
    found = sorted((root / ".jobs").glob(f"{issue}-*/job.json"))
    return found[0] if found else None


def read_issue(issue):
    try:
        raw = run("gh", "issue", "view", str(issue), "--json", "number,title,state,labels")
    except RuntimeError as error:
        stop("refused", f"issue #{issue} could not be read ({error})")
    data = json.loads(raw)
    data["labels"] = [label["name"] for label in data["labels"]]
    return data


def validate(issue):
    root = main_checkout()
    job = existing_job(root, issue)
    if job:
        stop("exists", job)
    data = read_issue(issue)
    if data["state"] != "OPEN":
        stop("refused", f"#{issue} is {data['state'].lower()}")
    if EPIC_LABEL in data["labels"]:
        stop("refused", f"#{issue} is an epic; start one of its sub-issues")
    if FEATURE_LABEL not in data["labels"] and not FEATURE_TITLE.match(data["title"]):
        stop("refused", f"#{issue} is not a Feature: no '{FEATURE_LABEL}' label and no [API|Web|UX|Test|Release] title prefix")
    return data


def check(issue):
    data = validate(issue)
    print(f"issue: {issue}\ntitle: {data['title']}\nok")


def create(issue, branch):
    data = validate(issue)
    prefix = re.match(rf"^[a-z]+/{issue}-([a-z0-9-]+)$", branch)
    if not prefix:
        stop("refused", f"branch '{branch}' is not <type>/{issue}-<slug>")
    slug = prefix.group(1)
    root = main_checkout()
    if run("git", "branch", "--list", branch, cwd=root):
        stop("refused", f"branch {branch} already exists")
    job_dir = root / ".jobs" / f"{issue}-{slug}"
    worktree = root / ".claude" / "worktrees" / f"{issue}-{slug}"
    if worktree.exists():
        stop("refused", f"{worktree} already exists")

    created = []
    try:
        run("git", "fetch", "origin", BASE, cwd=root)
        job_dir.mkdir(parents=True)
        created.append("job_dir")
        worktree.parent.mkdir(parents=True, exist_ok=True)
        run("git", "worktree", "add", "--no-track", "-b", branch, str(worktree), f"origin/{BASE}", cwd=root)
        created.append("worktree")
        (worktree / ".jobs").symlink_to(root / ".jobs", target_is_directory=True)
        job = {
            "issue": issue,
            "title": data["title"],
            "slug": slug,
            "branch": branch,
            "worktree": str(worktree),
            "base": BASE,
        }
        (job_dir / "job.json").write_text(json.dumps(job, indent=2, ensure_ascii=False) + "\n")
    except Exception as error:
        if "worktree" in created:
            subprocess.run(["git", "worktree", "remove", "--force", str(worktree)], cwd=root, capture_output=True)
            subprocess.run(["git", "branch", "-D", branch], cwd=root, capture_output=True)
        if "job_dir" in created:
            shutil.rmtree(job_dir, ignore_errors=True)
        stop("failed", f"{error}; everything created was removed")

    print(f"job: {job_dir}\nbranch: {branch}\nworktree: {worktree}\nok")


def usage():
    print(__doc__.strip())
    sys.exit(1)


if __name__ == "__main__":
    args = sys.argv[1:]
    if len(args) == 2 and args[0] == "check" and args[1].isdigit():
        check(int(args[1]))
    elif len(args) == 3 and args[0] == "create" and args[1].isdigit():
        create(int(args[1]), args[2])
    else:
        usage()
