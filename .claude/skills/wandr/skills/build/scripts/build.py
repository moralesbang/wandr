#!/usr/bin/env python3
"""Route a job's build and keep its to-do.

Usage:
  build.py route <job-folder>                Which path runs: the plan, Verify's findings (one-shot), or none.
  build.py begin <job-folder>                Set the status to building; on the one-shot path, append the F-lines.
  build.py next <job-folder>                 The next wave of tasks (plan path) or the next finding (one-shot).
  build.py tick <job-folder> <id>            Tick the line of a task or finding.
  build.py status <job-folder> <status>      Set todo.md's status line: building, needs-you or ready.
  build.py worktree add <job-folder> <id>    Create a task's branch and worktree from the tip of the job's branch, and install its dependencies.
  build.py worktree list <job-folder>        List the task worktrees left, with their commits and whether they hold the tip.
  build.py worktree remove <job-folder> <id> Remove a task's worktree, its branch and its test database.
  build.py base <job-folder>                 The commit the review diffs against.

Prints the details, then `ok` as the last line, on success. `route` and `begin` print `done: <next command>`
instead when there is nothing to build. Prints `refused: <reason>` and exits 1 otherwise.
"""

import json
import os
import re
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # keep __pycache__ out of every job worktree
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "plan" / "scripts"))
from plan import graph_of, parallel, tasks  # noqa: E402

EVIDENCE = Path(__file__).resolve().parents[3] / "scripts" / "test_evidence.py"
WAVE = 3
STATUSES = ("building", "needs-you", "ready")
LINE = re.compile(r"^- \[( |x)\] ((?:T|F)\d+) · (.+)$", re.M)
FINDING = re.compile(r"^### (F\d+) · (.+)$", re.M)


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


def lines(folder):
    path = folder / "todo.md"
    return [(box == "x", lid, title) for box, lid, title in LINE.findall(path.read_text())] if path.exists() else []


def decide(folder):
    """Return ('plan' | 'oneshot', None) or ('done', next command); refuse otherwise."""
    report = folder / "verification-report.md"
    if report.exists():
        verdict = status_of(report)
        if verdict == "passed":
            refuse("verification-report.md is passed; run /wandr:ship")
        if verdict != "fixes-needed":
            refuse(f"verification-report.md is {verdict}; Build runs only on fixes-needed")
        findings = [line for line in lines(folder) if line[1].startswith("F")]
        closed = status_of(folder / "todo.md") == "ready"
        if findings and closed and all(ticked for ticked, _, _ in findings):
            return "done", "/wandr:ship"
        return "oneshot", None
    if status_of(folder / "plan.md") != "ready":
        refuse(f"plan.md is {status_of(folder / 'plan.md')}; Build needs it ready")
    if not (folder / "todo.md").exists():
        refuse("todo.md does not exist; run /wandr:plan")
    if status_of(folder / "todo.md") == "ready":
        return "done", "/wandr:verify"
    return "plan", None


def route(folder):
    path, command = decide(folder)
    if path == "done":
        print(f"done: {command}")
        return
    print(f"path: {path}\nstatus: {status_of(folder / 'todo.md') or 'none'}\nok")


def write_status(folder, value):
    path = folder / "todo.md"
    text = path.read_text()
    if text.startswith("Status:"):
        text = text.split("\n", 1)[1] if "\n" in text else ""
        text = text.lstrip("\n")
    path.write_text(f"Status: {value}\n\n{text}")


def teams():
    if os.environ.get("CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS") == "1":
        return "on"
    root = Path(git("rev-parse", "--show-toplevel"))
    for name in ("settings.json", "settings.local.json"):
        path = root / ".claude" / name
        if path.exists():
            env = json.loads(path.read_text()).get("env", {})
            if str(env.get("CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS")) == "1":
                return "on"
    return "off"


def begin(folder):
    path, command = decide(folder)
    if path == "done":
        print(f"done: {command}")
        return
    new = []
    if path == "oneshot":
        have = {lid for _, lid, _ in lines(folder)}
        report = (folder / "verification-report.md").read_text()
        new = [f"- [ ] {fid} · {title.strip()}\n" for fid, title in FINDING.findall(report) if fid not in have]
        if not new and not any(lid.startswith("F") for lid in have):
            refuse("verification-report.md has no findings")
    write_status(folder, "building")
    if path == "oneshot":
        todo = folder / "todo.md"
        text = todo.read_text()
        todo.write_text(text + ("" if text.endswith("\n") else "\n") + "".join(new))
        for line in new:
            print(f"added: {line.strip()[6:]}")
    print(f"path: {path}\nteams: {teams()}\nok")


def next_work(folder):
    path, command = decide(folder)
    if path == "done":
        print(f"done: {command}")
        return
    todo = lines(folder)
    if path == "oneshot":
        pending = [lid for ticked, lid, _ in todo if lid.startswith("F") and not ticked]
        print(f"next: {pending[0]}\nok" if pending else "done\nok")
        return
    found = tasks((folder / "plan.md").read_text())
    graph = graph_of(found)
    ticked = {lid for done, lid, _ in todo if done}
    pending = [lid for done, lid, _ in todo if lid.startswith("T") and not done]
    if not pending:
        print("done\nok")
        return
    ready = [tid for tid in pending if tid in found and graph[tid] <= ticked]
    if not ready:
        refuse(f"no task is ready: {', '.join(pending)} wait on unticked blockers")
    wave = []
    for tid in ready:
        if len(wave) < WAVE and all(parallel(found, graph, tid, other) for other in wave):
            wave.append(tid)
    print(f"wave: {' '.join(wave)}\nok")


def tick(folder, lid):
    path = folder / "todo.md"
    text = path.read_text() if path.exists() else ""
    if re.search(rf"^- \[x\] {lid} · ", text, re.M):
        print(f"ticked: {lid} (already)\nok")
        return
    new, count = re.subn(rf"^- \[ \] {lid} · ", f"- [x] {lid} · ", text, flags=re.M)
    if not count:
        refuse(f"todo.md has no line for {lid}")
    path.write_text(new)
    print(f"ticked: {lid}\nok")


def set_status(folder, value):
    if value not in STATUSES:
        refuse(f"status must be one of {', '.join(STATUSES)}")
    if not (folder / "todo.md").exists():
        refuse("todo.md does not exist")
    if value == "ready" and subprocess.run((sys.executable, EVIDENCE, "check")).returncode != 0:
        refuse("ready requires local full-suite evidence; run test_evidence.py ensure")
    write_status(folder, value)
    print(f"status: {value}\nok")


def job(folder):
    path = folder / "job.json"
    if not path.exists():
        refuse(f"{path} does not exist")
    return json.loads(path.read_text())


def task_place(folder, lid):
    data = job(folder)
    main = Path(git("rev-parse", "--path-format=absolute", "--git-common-dir")).parent
    name = f"{data['issue']}-{data['slug']}--{lid}"
    return main / ".claude" / "worktrees" / name, f"{data['branch']}--{lid}", data["branch"]


def worktree(action, folder, lid=None):
    if action == "list":
        branch = job(folder)["branch"]
        porcelain = git("worktree", "list", "--porcelain")
        for block in porcelain.split("\n\n"):
            fields = dict(line.split(" ", 1) for line in block.splitlines() if " " in line)
            ref = fields.get("branch", "").removeprefix("refs/heads/")
            if not ref.startswith(f"{branch}--"):
                continue
            ahead = git("rev-list", "--count", f"{branch}..{ref}")
            held = subprocess.run(("git", "merge-base", "--is-ancestor", branch, ref)).returncode == 0
            print(f"task: {ref.rsplit('--', 1)[1]} · ahead {ahead} · tip {'merged' if held else 'missing'} · {fields['worktree']}")
        print("ok")
        return
    if not lid:
        refuse("worktree add and remove need a task id")
    path, branch, base = task_place(folder, lid)
    if action == "add":
        if path.exists():
            refuse(f"{path} already exists; inspect it or remove it first")
        git("worktree", "add", "-b", branch, str(path), base)
        installed = subprocess.run(("bun", "install", "--frozen-lockfile"), cwd=path, capture_output=True, text=True)
        if installed.returncode != 0:
            refuse(f"bun install failed in {path}:\n{installed.stderr.strip()}")
        print(f"worktree: {path}\nbranch: {branch}\nok")
    elif action == "remove":
        if path.exists():
            git("worktree", "remove", "--force", str(path))
        database = re.sub(r"[^a-z0-9_]", "_", f"wandr_test_{path.name}".lower())[:63]
        subprocess.run(
            ("docker", "compose", "exec", "-T", "postgres", "dropdb", "-U", "wandr", "--if-exists", database),
            cwd=path.parent.parent.parent, capture_output=True,
        )
        if git("branch", "--list", branch):
            git("branch", "-D", branch)
        print(f"removed: {lid}\nok")
    else:
        refuse(f"unknown worktree action {action}")


def base(folder):
    data = job(folder)
    upstream = f"origin/{data['base']}"  # the job branched from it; local main may be stale
    path, _ = decide(folder)
    if path == "oneshot" or (folder / "verification-report.md").exists():
        first = git("log", "--reverse", "--format=%H", "-E", r"--grep=\(F[0-9]+\)",
                    f"{upstream}..{data['branch']}").splitlines()
        if not first:
            refuse("no commit cites a finding (F1…) yet")
        print(f"base: {git('rev-parse', first[0] + '^')}\nok")
    else:
        print(f"base: {git('merge-base', upstream, data['branch'])}\nok")


def main():
    args = sys.argv[1:]
    commands = {
        ("route", 1): lambda: route(Path(args[1])),
        ("begin", 1): lambda: begin(Path(args[1])),
        ("next", 1): lambda: next_work(Path(args[1])),
        ("tick", 2): lambda: tick(Path(args[1]), args[2]),
        ("status", 2): lambda: set_status(Path(args[1]), args[2]),
        ("base", 1): lambda: base(Path(args[1])),
    }
    if args and (args[0], len(args) - 1) in commands:
        commands[(args[0], len(args) - 1)]()
    elif len(args) in (3, 4) and args[0] == "worktree":
        worktree(args[1], Path(args[2]), args[3] if len(args) == 4 else None)
    else:
        print(__doc__.strip())
        sys.exit(1)


if __name__ == "__main__":
    main()
