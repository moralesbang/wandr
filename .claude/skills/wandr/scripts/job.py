#!/usr/bin/env python3
"""Find the job of the current branch.

Usage:
  job.py    Print the job folder whose job.json names the current branch.

Prints `job: <path>`, `issue: <n>`, then `ok` as the last line. Prints `refused: <reason>` and exits 1 otherwise.
"""

import json
import subprocess
import sys
from pathlib import Path


def run(*args):
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode != 0:
        refuse(f"{' '.join(args)}: {result.stderr.strip()}")
    return result.stdout.strip()


def refuse(reason):
    print(f"refused: {reason}")
    sys.exit(1)


def main():
    if len(sys.argv) > 1:
        print(__doc__.strip())
        sys.exit(1)
    branch = run("git", "branch", "--show-current")
    if not branch:
        refuse("HEAD is detached; run from the job's worktree")
    common = Path(run("git", "rev-parse", "--path-format=absolute", "--git-common-dir"))
    jobs = common.parent / ".jobs"
    for path in sorted(jobs.glob("*/job.json")):
        job = json.loads(path.read_text())
        if job.get("branch") == branch:
            print(f"job: {path.parent}\nissue: {job['issue']}\nok")
            return
    refuse(f"no job for branch {branch}; run /wandr:start <n> from the main checkout")


if __name__ == "__main__":
    main()
