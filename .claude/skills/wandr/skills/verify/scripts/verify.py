#!/usr/bin/env python3
"""Route a job's verification and check its report.

Usage:
  verify.py route <job-folder>   Whether Verify runs: the build is done and no report has a verdict yet.
  verify.py begin <job-folder>   Write the report's status line (verifying) and print the diff range to judge.
  verify.py check <job-folder>   Check verification-report.md against spec.md: one verdict per item, findings linked.
  verify.py close <job-folder>   Check, then set the status the findings decide: fixes-needed or passed.

Prints the details, then `ok` as the last line, on success. `route` prints `done: <next command>` instead
when the report already has a verdict. Prints one `fail: <reason>` per problem, or `refused: <reason>`,
and exits 1 otherwise.
"""

import json
import re
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # keep __pycache__ out of every job worktree
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "plan" / "scripts"))
from plan import SPEC_ID, section  # noqa: E402

EVIDENCE = Path(__file__).resolve().parents[3] / "scripts" / "test_evidence.py"
REPORT = "verification-report.md"
VERDICTS = ("met", "not met", "unproven")
NEXT = {"fixes-needed": "/wandr:build", "passed": "/wandr:ship"}
LINE = re.compile(r"^- \[( |x)\] ((?:T|F)\d+) · ", re.M)
FINDING = re.compile(r"^### (F\d+) · (.+)$", re.M)
ROW = re.compile(r"^\|(.+)\|\s*$", re.M)


def refuse(reason):
    print(f"refused: {reason}")
    sys.exit(1)


def git(*args):
    result = subprocess.run(("git", *args), capture_output=True, text=True)
    if result.returncode != 0:
        refuse(f"git {' '.join(args)}: {result.stderr.strip()}")
    return result.stdout.strip()


def status_of(path):
    if not path.exists():
        return None
    match = re.match(r"Status:\s*([\w-]+)", path.read_text())
    return match.group(1) if match else None


def one_shot_done(todo):
    """Build's one-shot path is done: todo.md is ready and has F-lines, all ticked."""
    if status_of(todo) != "ready":
        return False
    fixes = [box for box, lid in LINE.findall(todo.read_text()) if lid.startswith("F")]
    return bool(fixes) and " " not in fixes


def decide(folder):
    """Return None when Verify should run, or the next command when the report has a verdict; refuse otherwise."""
    report = status_of(folder / REPORT)
    if report == "fixes-needed" and one_shot_done(folder / "todo.md"):
        return NEXT["passed"]
    if report in NEXT:
        return NEXT[report]
    if (folder / REPORT).exists() and report != "verifying":
        refuse(f"{REPORT} is {report}; expected verifying, fixes-needed or passed")
    if status_of(folder / "plan.md") != "ready":
        refuse(f"plan.md is {status_of(folder / 'plan.md')}; Verify needs the plan built")
    todo = folder / "todo.md"
    if status_of(todo) != "ready":
        refuse(f"todo.md is {status_of(todo)}; run /wandr:build until it is ready")
    lines = LINE.findall(todo.read_text())
    if any(lid.startswith("F") for _, lid in lines):
        refuse("todo.md has F-lines: the one-shot path ran; Verify runs once per job")
    open_tasks = [lid for box, lid in lines if box == " "]
    if not lines or open_tasks:
        refuse(f"todo.md has unticked tasks: {', '.join(open_tasks) or 'none listed'}")
    return None


def job(folder):
    path = folder / "job.json"
    if not path.exists():
        refuse(f"{path} does not exist")
    return json.loads(path.read_text())


def route(folder):
    command = decide(folder)
    if command:
        print(f"status: {status_of(folder / REPORT)}\ndone: {command}")
        return
    print(f"status: {status_of(folder / REPORT) or 'none'}\ngo\nok")


def has_evidence(commit):
    command = (sys.executable, EVIDENCE, "check", "--commit", commit)
    return subprocess.run(command).returncode == 0


def begin(folder):
    if decide(folder):
        refuse(f"{REPORT} already has a verdict; Verify runs once per job")
    data = job(folder)
    n = data["issue"]
    head = git("rev-parse", "--verify", "HEAD^{commit}")
    base = git("merge-base", f"origin/{data['base']}", head)
    if not has_evidence(head):
        refuse("Verify requires local full-suite evidence; run test_evidence.py ensure")
    (folder / REPORT).write_text(
        f"Status: verifying · Issue: [moralesbang/wandr#{n}](https://github.com/moralesbang/wandr/issues/{n})"
        f" · Spec: spec.md · Commit: {head}\n"
    )
    print(f"report: {folder / REPORT}\nrange: {base}...{head}\nok")


def verdict_rows(report):
    rows = []
    for match in ROW.finditer(section(report, "Verdicts")):
        cells = [c.strip() for c in match.group(1).split("|")]
        if len(cells) != 3 or cells[0] == "Item" or set(cells[0]) <= set("-: "):
            continue
        rows.append(cells)
    return rows


def findings(report):
    body = section(report, "Findings")
    heads = list(FINDING.finditer(body))
    found = {}
    for i, head in enumerate(heads):
        end = heads[i + 1].start() if i + 1 < len(heads) else len(body)
        parts = [p.strip() for p in head.group(2).split(" · ")]
        found[head.group(1)] = {"parts": parts, "body": body[head.end():end]}
    return found


def problems(folder):
    for name in ("spec.md", REPORT):
        if not (folder / name).exists():
            refuse(f"{folder / name} does not exist")
    spec, report = (folder / "spec.md").read_text(), (folder / REPORT).read_text()
    spec_ids = set(SPEC_ID.findall(spec))
    rows, found = verdict_rows(report), findings(report)
    fails, seen, linked = [], {}, {}

    if not rows:
        fails.append("no rows under ## Verdicts")
    for item, verdict, evidence in rows:
        if not SPEC_ID.fullmatch(item):
            fails.append(f"row '{item}' is not an AC, E or D id")
            continue
        if item in seen:
            fails.append(f"{item} has more than one row")
        seen[item] = verdict
        if not item.startswith("AC") and item not in spec_ids:
            fails.append(f"{item} is not in the spec")
        if verdict not in VERDICTS:
            fails.append(f"{item}'s verdict '{verdict}' is not one of {', '.join(VERDICTS)}")
            continue
        link = re.fullmatch(r"→\s*(F\d+)", evidence)
        if verdict == "met":
            if not evidence or link:
                fails.append(f"{item} is met but cites no evidence")
        elif not link:
            fails.append(f"{item} is {verdict} but points to no finding (→ F1)")
        elif link.group(1) not in found:
            fails.append(f"{item} points to {link.group(1)}, which doesn't exist")
        else:
            linked.setdefault(link.group(1), set()).add(item)
    for missing in sorted(spec_ids - seen.keys()):
        fails.append(f"{missing} of the spec has no verdict")

    for i, (fid, finding) in enumerate(found.items(), 1):
        if fid != f"F{i}":
            fails.append(f"{fid} is out of order: findings run F1, F2… with no gaps")
        if len(finding["parts"]) != 2 or finding["parts"][0] not in VERDICTS[1:]:
            fails.append(f"{fid}'s heading must be '### {fid} · <not met | unproven> · <item>'")
            continue
        verdict, items = finding["parts"][0], {i.strip() for i in finding["parts"][1].split(",")}
        for item in sorted(items):
            if seen.get(item) != verdict:
                fails.append(f"{fid} says {item} is {verdict}, but its row says {seen.get(item, 'nothing')}")
        if linked.get(fid, set()) != items:
            fails.append(f"{fid} names {', '.join(sorted(items))}, but rows point to it from {', '.join(sorted(linked.get(fid, []))) or 'none'}")
        if not re.search(r"^- What:\s*\S", finding["body"], re.M):
            fails.append(f"{fid} has no '- What:' line")

    if re.search(r"\bN/A\b", report):
        fails.append("the report says N/A: delete the section instead")
    return fails, found


def check(folder):
    fails, found = problems(folder)
    if fails:
        print("\n".join(f"fail: {f}" for f in fails))
        sys.exit(1)
    print(f"findings: {len(found)}\nok")


def close(folder):
    if decide(folder):
        refuse(f"{REPORT} already has a verdict")
    fails, found = problems(folder)
    if fails:
        print("\n".join(f"fail: {f}" for f in fails))
        sys.exit(1)
    value = "fixes-needed" if found else "passed"
    path = folder / REPORT
    first, _, rest = path.read_text().partition("\n")
    commit = re.search(r" · Commit: ([a-f0-9]{40}|[a-f0-9]{64})$", first)
    if not commit or not has_evidence(commit[1]):
        refuse("Verify no longer has evidence for the judged commit; restart Verify on the tested HEAD")
    path.write_text(re.sub(r"^Status:\s*[\w-]+", f"Status: {value}", first) + "\n" + rest)
    print(f"status: {value}\nnext: {NEXT[value]}\nok")


if __name__ == "__main__":
    args = sys.argv[1:]
    commands = {"route": route, "begin": begin, "check": check, "close": close}
    if len(args) == 2 and args[0] in commands:
        commands[args[0]](Path(args[1]))
    else:
        print(__doc__.strip())
        sys.exit(1)
