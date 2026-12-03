#!/usr/bin/env python3
"""Check a job's input to Ship, renumber clashing ADRs, record the pull request, check its body.

Usage:
  ship.py check <job-folder>          Is the work verified and ready to ship? Prints the job's `base`, and
                                      `pr: <n>` when job.json has one.
  ship.py adrs <job-folder>           Renumber the ADRs this branch adds whose number origin/<base> (fetched)
                                      already took. Stages the renames; commits nothing.
  ship.py record <job-folder> <pr>    Add `pr` to job.json.
  ship.py body <issue>                Read the pull request body from stdin and check its shape.

Prints the details, then `ok` as the last line, on success. Prints one `fail: <reason>` per problem,
or `refused: <reason>`, and exits 1 otherwise.
"""

import json
import os
import re
import subprocess
import sys
from pathlib import Path

ADR_DIR = "docs/adr"
ADR_NAME = re.compile(r"^(\d{4})-[a-z0-9-]+\.md$")
STATUS = re.compile(r"^Status: ([a-z-]+)")
F_LINE = re.compile(r"^- \[([ x])\] (F\d+) ", re.M)
SECTIONS = ("## Summary", "## Evidence", "## Merge Danger")
ATTRIBUTION = re.compile(r"co-authored-by|generated with \[?claude|🤖", re.I)
REPORT = re.compile(r"verification[- ]report", re.I)


def refuse(reason):
    print(f"refused: {reason}")
    sys.exit(1)


def git(*args):
    result = subprocess.run(["git", *args], capture_output=True, text=True)
    if result.returncode != 0:
        refuse(f"git {' '.join(args)}: {result.stderr.strip()}")
    return result.stdout


def status(path):
    if not path.exists():
        return None
    match = STATUS.match(path.read_text())
    return match.group(1) if match else ""


def load_job(folder):
    path = folder / "job.json"
    if not path.exists():
        refuse(f"{path} does not exist")
    return path, json.loads(path.read_text())


def check(folder):
    _, job = load_job(folder)
    if job.get("closed"):
        refuse(f"the job was closed on {job['closed']} ({job.get('outcome', 'no outcome')})")
    report = status(folder / "verification-report.md")
    if report is None:
        refuse("verification-report.md does not exist; run /wandr:verify")
    if report == "fixes-needed":
        todo_path = folder / "todo.md"
        todo = todo_path.read_text() if todo_path.exists() else ""
        lines = F_LINE.findall(todo)
        if not lines:
            refuse("the report says fixes-needed and todo.md has no F-lines; run /wandr:build")
        open_lines = [fid for box, fid in lines if box == " "]
        if open_lines:
            refuse(f"{', '.join(open_lines)} not ticked in todo.md; run /wandr:build")
        if status(todo_path) != "ready":
            refuse(f"todo.md is '{status(todo_path)}', not ready; run /wandr:build")
    elif report != "passed":
        refuse(f"verification-report.md is '{report}', not passed or fixes-needed")
    print(f"report: {report}\nbase: {base_of(job)}")
    if job.get("pr"):
        print(f"pr: {job['pr']}")
    print("ok")


def numbered(names):
    found = {}
    for name in names:
        match = ADR_NAME.match(Path(name).name)
        if match:
            found.setdefault(int(match.group(1)), []).append(Path(name).name)
    return found


def base_of(job):
    if not job.get("base"):
        refuse("job.json has no base")
    return job["base"]


def adrs(folder):
    base = base_of(load_job(folder)[1])
    target = f"origin/{base}"
    os.chdir(git("rev-parse", "--show-toplevel").strip())
    if git("status", "--porcelain").strip():
        refuse("the worktree has uncommitted changes; finish the rebase and commit first")
    if subprocess.run(["git", "rev-parse", "--verify", "--quiet", target], capture_output=True).returncode != 0:
        refuse(f"{target} does not exist; run git fetch origin {base}")
    on_base = numbered(git("ls-tree", "--name-only", f"{target}:{ADR_DIR}").split() if git("ls-tree", target, ADR_DIR).strip() else [])
    base_names = {name for names in on_base.values() for name in names}
    added = git("diff", "--name-only", "--diff-filter=A", f"{target}...HEAD", "--", ADR_DIR).split()
    here = numbered(p.name for p in Path(ADR_DIR).glob("*.md")) if Path(ADR_DIR).exists() else {}
    highest = max([*on_base, *here], default=0)

    renamed = []
    for path in sorted(added, key=lambda p: Path(p).name):
        name = Path(path).name
        match = ADR_NAME.match(name)
        if not match or name in base_names or int(match.group(1)) not in on_base:
            continue
        highest += 1
        new = f"{highest:04d}{name[4:]}"
        git("mv", f"{ADR_DIR}/{name}", f"{ADR_DIR}/{new}")
        renamed.append((name, new))

    for old, new in renamed:
        mentions = subprocess.run(["git", "grep", "-l", "-F", old], capture_output=True, text=True).stdout.split()
        for mention in mentions:
            file = Path(mention)
            file.write_text(file.read_text().replace(old, new))
            git("add", mention)
            print(f"reference: {mention}")
        print(f"renamed: {old} → {new}")
    print(f"clashes: {len(renamed)}\nok")


def record(folder, pr):
    path, job = load_job(folder)
    if job.get("pr") not in (None, pr):
        refuse(f"job.json already records pr {job['pr']}")
    job["pr"] = pr
    path.write_text(json.dumps(job, indent=2, ensure_ascii=False) + "\n")
    print(f"job: {path}\npr: {pr}\nok")


def body(issue, text):
    fails = []
    for heading in SECTIONS:
        if not re.search(rf"^{re.escape(heading)}\s*$", text, re.M):
            fails.append(f"no '{heading}' section")
    if not re.search(rf"^Closes #{issue}\s*$", text, re.M):
        fails.append(f"no 'Closes #{issue}' line")
    if "<!--" in text:
        fails.append("a template comment is left: delete it")
    for line in text.splitlines():
        if ATTRIBUTION.search(line):
            fails.append(f"'{line.strip()}': pull requests carry no attribution")
        if REPORT.search(line):
            fails.append(f"'{line.strip()}': the verification report stays out of the pull request")
    if fails:
        print("\n".join(f"fail: {f}" for f in fails))
        sys.exit(1)
    print("ok")


def usage():
    print(__doc__.strip())
    sys.exit(1)


if __name__ == "__main__":
    args = sys.argv[1:]
    if len(args) == 2 and args[0] == "check":
        check(Path(args[1]))
    elif len(args) == 2 and args[0] == "adrs":
        adrs(Path(args[1]).resolve())
    elif len(args) == 3 and args[0] == "record" and args[2].isdigit():
        record(Path(args[1]), int(args[2]))
    elif len(args) == 2 and args[0] == "body" and args[1].isdigit():
        body(int(args[1]), sys.stdin.read())
    else:
        usage()
