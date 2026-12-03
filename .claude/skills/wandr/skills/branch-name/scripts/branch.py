#!/usr/bin/env python3
"""Check a branch name for an issue.

Usage:
  branch.py check <issue> <name>   Check that the name is <type>/<issue>-<slug>, at most 50 characters, and a valid git branch name.

The types come from the Types table in ../../commit-name/template.md.

Prints the name, then `ok` as the last line, on success. Prints one `fail: <reason>` per problem,
or `refused: <reason>`, and exits 1 otherwise.
"""

import re
import subprocess
import sys
from pathlib import Path

TYPES = Path(__file__).resolve().parents[2] / "commit-name" / "template.md"
LIMIT = 50


def refuse(reason):
    print(f"refused: {reason}")
    sys.exit(1)


def types():
    match = re.search(r"^## Types\n(.*?)(?=^## |\Z)", TYPES.read_text(), re.M | re.S)
    found = re.findall(r"^\| `([a-z]+)` \|", match.group(1), re.M) if match else []
    if not found:
        refuse(f"no types found under '## Types' in {TYPES}")
    return found


def check(issue, name):
    fails = []
    if not re.match(rf"^({'|'.join(types())})/{issue}-[a-z0-9]+(-[a-z0-9]+)*$", name):
        fails.append(f"'{name}' is not <type>/{issue}-<slug>, with a commit-name type and a lowercase ASCII slug joined by '-'")
    if len(name) > LIMIT:
        fails.append(f"the name is {len(name)} characters, over {LIMIT}")
    ref = subprocess.run(["git", "check-ref-format", "--branch", name], capture_output=True, text=True)
    if ref.returncode != 0:
        fails.append("git check-ref-format --branch rejects it")
    if fails:
        print("\n".join(f"fail: {f}" for f in fails))
        sys.exit(1)
    print(f"branch: {name}\nok")


if __name__ == "__main__":
    args = sys.argv[1:]
    if len(args) == 3 and args[0] == "check" and args[1].isdigit():
        check(int(args[1]), args[2])
    else:
        print(__doc__.strip())
        sys.exit(1)
