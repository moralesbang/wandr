#!/usr/bin/env python3
"""Close a wandr job: remove its worktree, branches and job files, keeping job.json as a record.

Usage:
  teardown.py check <issue> --merged|--abandoned   Say what would be removed, or why the job can't be closed. Changes nothing.
  teardown.py run <issue> --merged|--abandoned     Remove it, then add `closed` and `outcome` to job.json.

Runs from anywhere in the repository: it resolves the main checkout itself.

Refuses while inbox.md has `open` entries, while the worktree has uncommitted changes, when the job is already
closed, and:
  --merged     unless job.json has a `pr` that gh reports MERGED, whose head is the job's branch and whose head
               commit is the local branch's tip.
  --abandoned  when job.json has a `pr` that is not CLOSED.

`run` removes, in order: the worktree, the local branch, the remote branch, the job folder's files except job.json.
Each check applies only while its object exists, so a cut run can be run again to finish.

Prints the details, then `ok` as the last line, on success. Prints `refused: <reason>` or `failed: <reason>` and
exits 1 otherwise.
"""

import json
import re
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path

REMOTE = "origin"
OPEN_ENTRY = re.compile(r"^### (\d+) · \S+ · open\s*$", re.M)


def run(*args, cwd=None):
    result = subprocess.run(args, cwd=cwd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"{' '.join(args)}: {result.stderr.strip() or result.stdout.strip()}")
    return result.stdout.strip()


def stop(kind, message):
    print(f"{kind}: {message}")
    sys.exit(1)


def main_checkout():
    try:
        common = run("git", "rev-parse", "--path-format=absolute", "--git-common-dir")
    except RuntimeError as error:
        stop("refused", f"not in a git repository ({error})")
    return Path(common).parent


def find_job(root, issue):
    found = sorted((root / ".jobs").glob(f"{issue}-*/job.json"))
    if not found:
        stop("refused", f"no job for #{issue} in {root / '.jobs'}")
    return found[0].parent, json.loads(found[0].read_text())


def registered_worktrees(root):
    out = run("git", "worktree", "list", "--porcelain", cwd=root)
    return {Path(line[len("worktree "):]).resolve() for line in out.splitlines() if line.startswith("worktree ")}


def local_tip(root, branch):
    result = subprocess.run(["git", "rev-parse", "--verify", "--quiet", f"refs/heads/{branch}"],
                            cwd=root, capture_output=True, text=True)
    return result.stdout.strip() if result.returncode == 0 else None


def remote_exists(root, branch):
    result = subprocess.run(["git", "ls-remote", "--exit-code", "--heads", REMOTE, branch],
                            cwd=root, capture_output=True, text=True)
    if result.returncode == 2:
        return False
    if result.returncode != 0:
        raise RuntimeError(f"git ls-remote {REMOTE} {branch}: {result.stderr.strip()}")
    return True


def read_pr(pr):
    try:
        raw = run("gh", "pr", "view", str(pr), "--json", "state,headRefName,headRefOid")
    except RuntimeError as error:
        stop("refused", f"PR #{pr} could not be read ({error})")
    return json.loads(raw)


def validate(issue, outcome):
    """Check the job can be closed; return what exists to remove. Changes nothing."""
    root = main_checkout()
    job_dir, job = find_job(root, issue)
    if "closed" in job:
        stop("refused", f"#{issue} was already closed on {job['closed']} ({job.get('outcome')})")

    inbox = job_dir / "inbox.md"
    if inbox.exists():
        open_entries = OPEN_ENTRY.findall(inbox.read_text())
        if open_entries:
            stop("refused", f"{inbox} has open entries ({', '.join(open_entries)}); triage them first")

    branch = job["branch"]
    worktree = Path(job["worktree"])
    registered = worktree.resolve() in registered_worktrees(root)
    if worktree.exists() and not registered:
        stop("refused", f"{worktree} exists but is not a registered worktree; remove it by hand")
    if registered and worktree.exists():
        dirty = run("git", "status", "--porcelain", cwd=worktree)
        if dirty:
            stop("refused", f"{worktree} has uncommitted changes:\n{dirty}")

    tip = local_tip(root, branch)
    pr = job.get("pr")
    if outcome == "merged":
        if not pr:
            stop("refused", f"{job_dir / 'job.json'} has no pr; use --abandoned for a job without a pull request")
        data = read_pr(pr)
        if data["state"] != "MERGED":
            stop("refused", f"PR #{pr} is {data['state'].lower()}, not merged")
        if data["headRefName"] != branch:
            stop("refused", f"PR #{pr} is for {data['headRefName']}, not the job's branch {branch}")
        if tip and tip != data["headRefOid"]:
            stop("refused", f"{branch} is at {tip[:7]} but PR #{pr} merged {data['headRefOid'][:7]}; "
                            "the local branch is behind or has commits the PR didn't merge")
    elif pr:
        data = read_pr(pr)
        if data["state"] != "CLOSED":
            stop("refused", f"PR #{pr} is {data['state'].lower()}; --abandoned needs it closed without merging")

    try:
        remote = remote_exists(root, branch)
    except RuntimeError as error:
        stop("refused", str(error))
    files = sorted(p for p in job_dir.iterdir() if p.name != "job.json")
    return {
        "root": root, "job_dir": job_dir, "job": job, "branch": branch, "worktree": worktree,
        "registered": registered, "tip": tip, "remote": remote, "files": files,
    }


def check(issue, outcome):
    plan = validate(issue, outcome)
    if plan["registered"]:
        print(f"will remove: worktree {plan['worktree']}")
    if plan["tip"]:
        print(f"will remove: branch {plan['branch']} ({plan['tip'][:7]})")
    if plan["remote"]:
        print(f"will remove: remote branch {REMOTE}/{plan['branch']}")
    for path in plan["files"]:
        print(f"will remove: {path}")
    print(f"keep: {plan['job_dir'] / 'job.json'}\nok")


def teardown(issue, outcome):
    plan = validate(issue, outcome)
    root, job_dir, branch, worktree = plan["root"], plan["job_dir"], plan["branch"], plan["worktree"]
    step = "worktree"
    try:
        if plan["registered"]:
            if worktree.exists():
                run("git", "worktree", "remove", str(worktree), cwd=root)
            else:
                run("git", "worktree", "prune", cwd=root)
            print(f"removed: worktree {worktree}")
        step = "branch"
        if plan["tip"]:
            run("git", "branch", "-D", branch, cwd=root)
            print(f"removed: branch {branch} (was {plan['tip'][:7]})")
        step = "remote branch"
        if plan["remote"]:
            run("git", "push", REMOTE, "--delete", branch, cwd=root)
            print(f"removed: remote branch {REMOTE}/{branch}")
        step = "job files"
        for path in plan["files"]:
            if path.is_dir() and not path.is_symlink():
                shutil.rmtree(path)
            else:
                path.unlink()
            print(f"removed: {path}")
        step = "job.json"
        job = dict(plan["job"], closed=date.today().isoformat(), outcome=outcome)
        (job_dir / "job.json").write_text(json.dumps(job, indent=2, ensure_ascii=False) + "\n")
    except Exception as error:
        stop("failed", f"{step}: {error}; run it again to finish")
    print(f"kept: {job_dir / 'job.json'} (closed {job['closed']}, {outcome})\nok")


def usage():
    print(__doc__.strip())
    sys.exit(1)


if __name__ == "__main__":
    args = sys.argv[1:]
    flags = {"--merged": "merged", "--abandoned": "abandoned"}
    if len(args) == 3 and args[0] in ("check", "run") and args[1].isdigit() and args[2] in flags:
        (check if args[0] == "check" else teardown)(int(args[1]), flags[args[2]])
    else:
        usage()
