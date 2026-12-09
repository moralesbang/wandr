#!/usr/bin/env python3
"""Support for a merged job's retro.

Usage:
  retro.py sessions <issue>   List the Claude Code transcripts of the job's stages, oldest first.
  retro.py check <issue>      Check retro.md: status `done`, and every candidate linked to an inbox entry from retro.

Runs from anywhere in the repository: it resolves the main checkout itself.

`sessions` prints `transcript: <path> <size>` per file: the job's worktree sessions (spec, plan, build, verify,
ship) and the main checkout's sessions whose first prompt names the job (start, retro, inbox). A transcript is
JSON lines and can be large: grep it, never read it whole.

`check` wants retro.md shaped as:

  Status: done · Issue: [owner/repo#<n>](…)

  1. <severity> · <category> · <one line> → inbox #<m>
  …   (or the single line `No candidates.`)

and every `inbox #<m>` to be an entry of inbox.md whose From is `#<n> / retro`.
Prints details, then `ok` as the last line; `refused: <reason>` and exit 1 otherwise.
"""

import json
import re
import subprocess
import sys
from pathlib import Path

PROJECTS = Path.home() / ".claude" / "projects"
CANDIDATE = re.compile(r"^\d+\. .+ → inbox #(\d+)\s*$")


def stop(message):
    print(f"refused: {message}")
    sys.exit(1)


def find_job(issue):
    done = subprocess.run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
                          capture_output=True, text=True)
    if done.returncode != 0:
        stop(f"not in a git repository ({done.stderr.strip()})")
    root = Path(done.stdout.strip()).parent
    found = sorted((root / ".jobs").glob(f"{issue}-*/job.json"))
    if not found:
        stop(f"no job for #{issue} in {root / '.jobs'}")
    return root, found[0].parent, json.loads(found[0].read_text())


def slug(path):
    return re.sub(r"[^A-Za-z0-9]", "-", str(path))


def opening(path, messages=5):
    """The first user messages of a transcript, joined: a slash command may follow a caveat message."""
    found = []
    with path.open() as lines:
        for line in lines:
            try:
                event = json.loads(line)
            except json.JSONDecodeError:
                continue
            message = event.get("message") or {}
            if event.get("type") == "user" and message.get("role") == "user":
                content = message.get("content")
                found.append(content if isinstance(content, str) else json.dumps(content)[:2000])
                if len(found) == messages:
                    break
    return "\n".join(found)


def sessions(issue):
    root, _, job = find_job(issue)
    found = list((PROJECTS / slug(job["worktree"])).glob("*.jsonl"))
    # `claude -p "/wandr:start 46"` and an interactive /wandr:start record the command differently.
    names = re.compile(rf"/wandr:\w+(?:\s+|</command-name>\s*<command-args>\s*)#?{issue}\b")
    found += [p for p in (PROJECTS / slug(root)).glob("*.jsonl") if names.search(opening(p))]
    for path in sorted(found, key=lambda p: p.stat().st_mtime):
        print(f"transcript: {path} {path.stat().st_size}")
    if not found:
        print(f"warn: no transcript found under {PROJECTS} for #{issue}; judge from the other sources")
    print("ok")


def check(issue):
    _, folder, _ = find_job(issue)
    retro = folder / "retro.md"
    if not retro.exists():
        stop(f"{retro} does not exist")
    lines = retro.read_text().splitlines()
    if not lines or not lines[0].startswith("Status: done"):
        stop("retro.md's first line must be `Status: done · Issue: …`")
    inbox = (folder / "inbox.md").read_text() if (folder / "inbox.md").exists() else ""
    from_retro = {int(m[1]) for m in re.finditer(
        rf"^### (\d+) · [\w-]+ · .+\n(?:- (?!From:).*\n)*- From: #{issue} / retro\s*$", inbox, re.M)}
    linked = [int(m[1]) for m in map(CANDIDATE.match, lines) if m]
    if not linked and "No candidates." not in lines:
        stop("retro.md lists no `<k>. … → inbox #<m>` candidate and doesn't say `No candidates.`")
    missing = [m for m in linked if m not in from_retro]
    if missing:
        stop(f"inbox has no entry from `#{issue} / retro` numbered {', '.join(map(str, missing))}")
    print(f"candidates: {len(linked)}\nok")


if __name__ == "__main__":
    args = sys.argv[1:]
    if len(args) == 2 and args[0] in ("sessions", "check") and args[1].isdigit():
        (sessions if args[0] == "sessions" else check)(int(args[1]))
    else:
        print(__doc__.strip())
        sys.exit(1)
