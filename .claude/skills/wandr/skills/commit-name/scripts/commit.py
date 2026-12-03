#!/usr/bin/env python3
"""Check a commit message against the commit-name template.

Usage:
  commit.py check   Read the whole message from stdin and check its header, layout and footers.

The types come from the Types table in ../template.md.

Prints the header, then `ok` as the last line, on success. Prints one `fail: <reason>` per problem,
or `refused: <reason>`, and exits 1 otherwise.
"""

import re
import sys
from pathlib import Path

TEMPLATE = Path(__file__).resolve().parent.parent / "template.md"
LIMIT = 72
FOOTER = re.compile(r"^(BREAKING CHANGE|Refs): ")


def refuse(reason):
    print(f"refused: {reason}")
    sys.exit(1)


def types():
    match = re.search(r"^## Types\n(.*?)(?=^## |\Z)", TEMPLATE.read_text(), re.M | re.S)
    found = re.findall(r"^\| `([a-z]+)` \|", match.group(1), re.M) if match else []
    if not found:
        refuse(f"no types found under '## Types' in {TEMPLATE}")
    return found


def check(message):
    lines = message.rstrip("\n").split("\n")
    header = lines[0]
    if not header.strip():
        refuse("the message is empty")
    fails = []

    pattern = rf"^({'|'.join(types())})(\([a-z0-9-]+\))?!?: [^ ].*[^.]$"
    if not re.match(pattern, header):
        fails.append(f"the header is not '<type>(<scope>)!: <subject>' with a known type, a lowercase scope and no final period: {header}")
    if len(header) > LIMIT:
        fails.append(f"the header is {len(header)} characters, over {LIMIT}")

    rest = lines[1:]
    if rest and rest[0].strip():
        fails.append("the header is not followed by a blank line")
    for i in range(1, len(rest)):
        if not rest[i].strip() and not rest[i - 1].strip():
            fails.append("two blank lines in a row: keep one between parts")
            break
    for line in rest:
        if not FOOTER.match(line) and len(line) > LIMIT:
            fails.append(f"a body line is {len(line)} characters, over {LIMIT}: {line}")
        if line.lower().startswith("co-authored-by:"):
            fails.append(f"'{line}': commits carry no attribution trailers")
        if line.startswith("Refs:") and not re.match(r"^Refs: #\d+$", line):
            fails.append(f"'{line}' is not 'Refs: #<issue>'")

    bang = bool(re.match(r"^[a-z]+(\([a-z0-9-]+\))?!:", header))
    breaking = any(line.startswith("BREAKING CHANGE: ") for line in rest)
    if bang != breaking:
        fails.append("'!' in the header and the 'BREAKING CHANGE:' footer go together: both or neither")

    if fails:
        print("\n".join(f"fail: {f}" for f in fails))
        sys.exit(1)
    print(f"header: {header}\nok")


if __name__ == "__main__":
    if sys.argv[1:] == ["check"]:
        check(sys.stdin.read())
    else:
        print(__doc__.strip())
        sys.exit(1)
