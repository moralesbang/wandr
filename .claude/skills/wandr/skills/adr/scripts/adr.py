#!/usr/bin/env python3
"""Number and check architecture decision records in docs/adr/ of the current worktree.

Usage:
  adr.py next           Print the next ADR number: one past the highest in docs/adr/, four digits.
  adr.py check <file>   Check an ADR's file name, title and sections.

Prints the details, then `ok` as the last line, on success. Prints one `fail: <reason>` per problem,
or `refused: <reason>`, and exits 1 otherwise.
"""

import re
import subprocess
import sys
from pathlib import Path

NAME = re.compile(r"^(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$")
SECTIONS = ("Considered Options", "Consequences")


def refuse(reason):
    print(f"refused: {reason}")
    sys.exit(1)


def adr_dir():
    result = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if result.returncode != 0:
        refuse(f"not in a git worktree ({result.stderr.strip()})")
    return Path(result.stdout.strip()) / "docs" / "adr"


def numbers(folder):
    found = {}
    for path in folder.glob("*.md") if folder.exists() else []:
        match = NAME.match(path.name)
        if match:
            found.setdefault(int(match.group(1)), []).append(path)
    return found


def next_number():
    folder = adr_dir()
    taken = numbers(folder)
    print(f"folder: {folder}\nnumber: {max(taken, default=0) + 1:04d}\nok")


def check(file):
    path = Path(file)
    if not path.is_file():
        refuse(f"{path} does not exist")
    fails = []
    match = NAME.match(path.name)
    if not match:
        fails.append(f"{path.name} is not NNNN-slug.md (four digits, lowercase kebab-case slug)")
    else:
        number = int(match.group(1))
        others = [p.name for p in numbers(path.resolve().parent).get(number, []) if p.resolve() != path.resolve()]
        for other in others:
            fails.append(f"{other} has the same number")

    lines = path.read_text().splitlines()
    if not lines or not re.match(r"^# \S", lines[0]):
        fails.append("the first line is not the title, as '# <decision>'")
    body = [line for line in lines[1:] if line.strip() and not line.startswith("#")]
    if not body:
        fails.append("there is no paragraph under the title")
    if any("<!--" in line for line in lines):
        fails.append("a template comment is left: delete it")
    fenced = False
    for line in lines[1:]:
        if line.lstrip().startswith("```"):
            fenced = not fenced
        if fenced or line.lstrip().startswith("```"):
            continue
        heading = re.match(r"^(#+) (.*)$", line)
        if heading and (heading.group(1) != "##" or heading.group(2).strip() not in SECTIONS):
            fails.append(f"'{line}' is not a section of the template ({', '.join(SECTIONS)})")
        if re.match(r"^\W*Status\s*:", line, re.I):
            fails.append("it has a Status field")

    if fails:
        print("\n".join(f"fail: {f}" for f in fails))
        sys.exit(1)
    print(f"adr: {path}\nok")


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["next"]:
        next_number()
    elif len(args) == 2 and args[0] == "check":
        check(args[1])
    else:
        print(__doc__.strip())
        sys.exit(1)
