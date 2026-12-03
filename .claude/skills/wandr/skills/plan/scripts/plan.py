#!/usr/bin/env python3
"""Check a job's plan and write its to-do.

Usage:
  plan.py check <job-folder>   Check plan.md against spec.md and inbox.md; list the tasks that can run in parallel.
  plan.py todo <job-folder>    Write todo.md from plan.md's tasks, every box unticked.

Prints the details, then `ok` as the last line, on success. Prints one `fail: <reason>` per problem,
or `refused: <reason>`, and exits 1 otherwise.
"""

import re
import sys
from itertools import combinations
from pathlib import Path

SPEC_ID = re.compile(r"\b(?:AC|E|D)\d+\b")
TASK = re.compile(r"^### (T\d+) · (.+)$", re.M)
FIELD = re.compile(r"^- ([A-Za-z ]+):\s*(.*)$", re.M)
REQUIRED = ("Blocked by", "Proof", "Files likely touched")


def refuse(reason):
    print(f"refused: {reason}")
    sys.exit(1)


def read(folder, name):
    path = folder / name
    if not path.exists():
        refuse(f"{path} does not exist")
    return path.read_text()


def section(text, title):
    match = re.search(rf"^## {re.escape(title)}\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    return match.group(1) if match else ""


def tasks(plan):
    body = section(plan, "Tasks")
    heads = list(TASK.finditer(body))
    found = {}
    for i, head in enumerate(heads):
        end = heads[i + 1].start() if i + 1 < len(heads) else len(body)
        fields = {k.strip(): v.strip() for k, v in FIELD.findall(body[head.end():end])}
        found[head.group(1)] = {"title": head.group(2).strip(), **fields}
    return found


def blockers(task):
    return set(re.findall(r"\bT\d+\b", task.get("Blocked by", "")))


def files(task):
    return set(re.findall(r"`([^`]+)`", task.get("Files likely touched", "")))


def reachable(graph, start):
    seen, stack = set(), list(graph[start])
    while stack:
        node = stack.pop()
        if node not in seen and node in graph:
            seen.add(node)
            stack.extend(graph[node])
    return seen


def graph_of(found):
    return {tid: blockers(task) & found.keys() for tid, task in found.items()}


def parallel(found, graph, a, b):
    """Two tasks can run together when neither reaches the other and they share no files."""
    independent = a not in reachable(graph, b) and b not in reachable(graph, a)
    return independent and not files(found[a]) & files(found[b])


def check(folder):
    spec, plan = read(folder, "spec.md"), read(folder, "plan.md")
    inbox = (folder / "inbox.md").read_text() if (folder / "inbox.md").exists() else ""
    found = tasks(plan)
    fails = []
    if not found:
        fails.append("no tasks under ## Tasks")

    spec_ids = set(SPEC_ID.findall(spec))
    closed = set()
    for tid, task in found.items():
        ids = set(SPEC_ID.findall(task.get("Closes", "")))
        closed |= ids
        for invented in sorted(ids - spec_ids):
            fails.append(f"{tid} closes {invented}, which the spec doesn't define")
        if not ids and not task.get("Done when"):
            fails.append(f"{tid} closes nothing and has no 'Done when'")
        for name in REQUIRED:
            if not task.get(name):
                fails.append(f"{tid} has no '{name}'")
        if re.search(r"\band\b", task["title"], re.I):
            fails.append(f"{tid}'s title has an 'and': split it")
        for missing in sorted(blockers(task) - found.keys()):
            fails.append(f"{tid} is blocked by {missing}, which doesn't exist")
    for uncovered in sorted(spec_ids - closed):
        fails.append(f"{uncovered} is in no task's Closes")

    graph = graph_of(found)
    for tid in graph:
        if tid in reachable(graph, tid):
            fails.append(f"Blocked by has a cycle through {tid}")
            break

    if re.search(r"\bN/A\b", plan):
        fails.append("a section says N/A: delete it instead")

    entries = set(re.findall(r"^### (\d+) · ", inbox, re.M))
    for line in section(plan, "Assumptions").splitlines():
        aid = re.match(r"^\W*(A\d+)", line)
        if not aid:
            continue
        link = re.search(r"inbox #(\d+)", line)
        if not link:
            fails.append(f"{aid.group(1)} links to no inbox entry")
        elif link.group(1) not in entries:
            fails.append(f"{aid.group(1)} links to inbox #{link.group(1)}, which doesn't exist")

    if fails:
        print("\n".join(f"fail: {f}" for f in fails))
        sys.exit(1)

    for a, b in combinations(found, 2):
        if parallel(found, graph, a, b):
            print(f"parallel: {a} {b}")
    print("ok")


def todo(folder):
    found = tasks(read(folder, "plan.md"))
    if not found:
        refuse("plan.md has no tasks")
    path = folder / "todo.md"
    if path.exists() and re.search(r"^- \[x\]", path.read_text(), re.M):
        refuse("todo.md has ticked boxes; Build has started")
    path.write_text("".join(f"- [ ] {tid} · {t['title']}\n" for tid, t in found.items()))
    print(f"todo: {path}\nok")


if __name__ == "__main__":
    args = sys.argv[1:]
    if len(args) == 2 and args[0] in ("check", "todo"):
        {"check": check, "todo": todo}[args[0]](Path(args[1]))
    else:
        print(__doc__.strip())
        sys.exit(1)
