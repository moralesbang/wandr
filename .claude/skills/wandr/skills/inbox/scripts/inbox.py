#!/usr/bin/env python3
"""Resolve a wandr job's inbox: every `open` entry ends discarded, as a comment on the open issue it
duplicates, or as a new GitHub issue.

Usage:
  inbox.py list <issue>    Print the job's open entries and the repository's open issues, as JSON.
  inbox.py apply <issue>   Apply the decisions read as JSON on stdin; once no entry is open, write inbox-report.md.
  inbox.py check <issue>   `ok` when no entry is open; `refused:` naming the open ones otherwise.

Runs from anywhere in the repository: it resolves the main checkout itself.

Decisions are a JSON list with one object per open entry:
  {"entry": 3, "action": "discard", "why": "…"}                        already resolved or obsolete
  {"entry": 4, "action": "duplicate", "issue": 80, "why": "…"}         an open issue already covers it
  {"entry": 5, "action": "issue", "title": "…", "body": "…", "type": "Task"}   new work (type: Task, Bug or Feature)

The script, not the caller, decides where a new issue lands: `contradiction` and `weak-spot` go to Todo,
`follow-up` to Backlog. A duplicate gets a comment on that issue naming the job and the entry. Each entry is
rewritten in inbox.md as soon as its GitHub side is done (`discarded` or `promoted → #M`, plus a
`- Resolution:` line), and an issue whose exact title is already open is reused, so a cut run is finished by
running the same decisions again. `apply` refuses the whole list, writing nothing, when a decision names an
entry that is not open, an issue that is not open, or lacks a field.

Prints one line per entry, then `ok` as the last line. Prints `refused: <reason>` or `failed: <reason>` and
exits 1 otherwise.
"""

import json
import os
import re
import subprocess
import sys
from pathlib import Path

GH = os.environ.get("WANDR_GH", "gh")
COLUMN = {"contradiction": "Todo", "weak-spot": "Todo", "follow-up": "Backlog"}
TYPES = ("Task", "Bug", "Feature")
HEADING = re.compile(r"^### (\d+) · ([\w-]+) · (.+?)\s*$")


def stop(kind, message):
    print(f"{kind}: {message}")
    sys.exit(1)


def run(*args, cwd=None, stdin=None):
    result = subprocess.run(args, cwd=cwd, capture_output=True, text=True, input=stdin)
    if result.returncode != 0:
        raise RuntimeError(f"{' '.join(args[:4])}: {result.stderr.strip() or result.stdout.strip()}")
    return result.stdout.strip()


def find_job(issue):
    try:
        common = run("git", "rev-parse", "--path-format=absolute", "--git-common-dir")
    except RuntimeError as error:
        stop("refused", f"not in a git repository ({error})")
    root = Path(common).parent
    found = sorted((root / ".jobs").glob(f"{issue}-*/job.json"))
    if not found:
        stop("refused", f"no job for #{issue} in {root / '.jobs'}")
    return root, found[0].parent, json.loads(found[0].read_text())


# ── inbox.md ─────────────────────────────────────────────────────────────────

def entries(folder):
    """[{n, type, status, start, end, lines}] in file order; start/end index the heading and the next one."""
    path = folder / "inbox.md"
    lines = path.read_text().splitlines() if path.exists() else []
    found = []
    for i, line in enumerate(lines):
        match = HEADING.match(line)
        if match:
            if found:
                found[-1]["end"] = i
            found.append({"n": int(match[1]), "type": match[2], "status": match[3], "start": i, "end": len(lines)})
    for entry in found:
        entry["lines"] = lines[entry["start"]:entry["end"]]
    return lines, found


def field(entry, name):
    for line in entry["lines"]:
        if line.startswith(f"- {name}:"):
            return line.split(":", 1)[1].strip()
    return ""


def open_entries(folder):
    return [e for e in entries(folder)[1] if e["status"] == "open"]


def resolve(folder, n, status, resolution):
    """Rewrite entry n's heading status and add its Resolution line, keeping every other line."""
    lines, found = entries(folder)
    entry = next(e for e in found if e["n"] == n)
    body = [line for line in entry["lines"][1:] if not line.startswith("- Resolution:")]
    while body and not body[-1].strip():
        body.pop()
    block = [f"### {n} · {entry['type']} · {status}", *body, f"- Resolution: {resolution}", ""]
    lines[entry["start"]:entry["end"]] = block
    (folder / "inbox.md").write_text("\n".join(lines).rstrip("\n") + "\n")


# ── GitHub ───────────────────────────────────────────────────────────────────

def repo_slug(root):
    return json.loads(run(GH, "repo", "view", "--json", "nameWithOwner", cwd=root))["nameWithOwner"]


def open_issues(root):
    return json.loads(run(GH, "issue", "list", "--state", "open", "--limit", "500",
                          "--json", "number,title,labels", cwd=root))


def graphql(root, query, **variables):
    args = [GH, "api", "graphql", "-f", f"query={query}"]
    for key, value in variables.items():
        args += ["-F" if isinstance(value, int) else "-f", f"{key}={value}"]
    return json.loads(run(*args, cwd=root))["data"]


def create_issue(root, decision, entry, job, existing):
    """Open the issue (or reuse an open one with the same title), set its type and status. Return its number."""
    column = COLUMN[entry["type"]]
    same = [i for i in existing if i["title"] == decision["title"]]
    if same:
        number = same[0]["number"]
    else:
        body = (f"{decision['body'].rstrip()}\n\n---\nFrom the inbox of #{job['issue']} "
                f"(entry {entry['n']} · {entry['type']} · {field(entry, 'From') or 'unknown stage'}).\n")
        url = run(GH, "issue", "create", "--title", decision["title"], "--body-file", "-", cwd=root, stdin=body)
        number = int(url.rstrip("/").rsplit("/", 1)[1])
    owner, name = repo_slug(root).split("/")
    data = graphql(root, "query($o:String!,$n:String!,$i:Int!){repository(owner:$o,name:$n){"
                         "issue(number:$i){id} planningStatuses(first:20){nodes{id name}} "
                         "issueTypes(first:20){nodes{id name}}}}", o=owner, n=name, i=number)["repository"]
    status_id = {s["name"]: s["id"] for s in data["planningStatuses"]["nodes"]}.get(column)
    type_id = {t["name"]: t["id"] for t in data["issueTypes"]["nodes"]}.get(decision.get("type") or "Task")
    if not status_id:
        raise RuntimeError(f"the repository has no issue status {column}")
    if type_id:
        graphql(root, "mutation($i:ID!,$t:ID!){updateIssueIssueType(input:{issueId:$i,issueTypeId:$t}){clientMutationId}}",
                i=data["issue"]["id"], t=type_id)
    graphql(root, "mutation($i:ID!,$s:ID!){setIssueStatus(input:{issueId:$i,statusId:$s}){clientMutationId}}",
            i=data["issue"]["id"], s=status_id)
    return number, column


# ── commands ─────────────────────────────────────────────────────────────────

def cmd_list(issue):
    root, folder, job = find_job(issue)
    try:
        issues = open_issues(root)
    except RuntimeError as error:
        stop("failed", f"open issues could not be read ({error})")
    print(json.dumps({
        "job": {"issue": job["issue"], "title": job.get("title"), "pr": job.get("pr"), "folder": str(folder)},
        "open": [{"entry": e["n"], "type": e["type"], "column": COLUMN.get(e["type"]),
                  "text": "\n".join(e["lines"][1:]).strip()} for e in open_entries(folder)],
        "open_issues": [{"number": i["number"], "title": i["title"]} for i in issues],
    }, ensure_ascii=False, indent=1))
    print("ok")


def validate(decisions, pending, issues):
    if not isinstance(decisions, list):
        stop("refused", "decisions must be a JSON list")
    by_entry, numbers = {e["n"]: e for e in pending}, {i["number"] for i in issues}
    seen = set()
    for d in decisions:
        n = d.get("entry") if isinstance(d, dict) else None
        if n not in by_entry:
            stop("refused", f"entry {n} is not open in inbox.md")
        if n in seen:
            stop("refused", f"entry {n} has two decisions")
        seen.add(n)
        action = d.get("action")
        if by_entry[n]["type"] not in COLUMN:
            stop("refused", f"entry {n} has type {by_entry[n]['type']}, not one of {', '.join(COLUMN)}")
        if action == "discard" and not d.get("why"):
            stop("refused", f"entry {n}: discard needs `why`")
        elif action == "duplicate" and d.get("issue") not in numbers:
            stop("refused", f"entry {n}: #{d.get('issue')} is not an open issue")
        elif action == "issue" and not (d.get("title") and d.get("body")):
            stop("refused", f"entry {n}: issue needs `title` and `body`")
        elif action == "issue" and (d.get("type") or "Task") not in TYPES:
            stop("refused", f"entry {n}: type must be one of {', '.join(TYPES)}")
        elif action not in ("discard", "duplicate", "issue"):
            stop("refused", f"entry {n}: action must be discard, duplicate or issue")


def cmd_apply(issue):
    root, folder, job = find_job(issue)
    try:
        decisions = json.loads(sys.stdin.read() or "[]")
    except json.JSONDecodeError as error:
        stop("refused", f"decisions are not JSON ({error})")
    pending = {e["n"]: e for e in open_entries(folder)}
    try:
        issues = open_issues(root)
    except RuntimeError as error:
        stop("failed", f"open issues could not be read ({error})")
    validate(decisions, pending.values(), issues)
    for d in decisions:
        entry, n = pending[d["entry"]], d["entry"]
        try:
            if d["action"] == "discard":
                resolve(folder, n, "discarded", d["why"])
                print(f"entry {n}: discarded")
            elif d["action"] == "duplicate":
                comment = (f"Seen again in the job of #{job['issue']} (inbox entry {n} · {entry['type']} · "
                           f"{field(entry, 'From')}):\n\n> {field(entry, 'What')}\n")
                run(GH, "issue", "comment", str(d["issue"]), "--body-file", "-", cwd=root, stdin=comment)
                resolve(folder, n, "discarded", f"duplicate of #{d['issue']} (commented)"
                                                + (f": {d['why']}" if d.get("why") else ""))
                print(f"entry {n}: duplicate of #{d['issue']}")
            else:
                number, column = create_issue(root, d, entry, job, issues)
                resolve(folder, n, f"promoted → #{number}", f"#{number} in {column}")
                issues.append({"number": number, "title": d["title"]})
                print(f"entry {n}: promoted → #{number} ({column})")
        except RuntimeError as error:
            stop("failed", f"entry {n}: {error}; run the same decisions again to finish")
    left = open_entries(folder)
    if left:
        stop("refused", f"still open: {', '.join(str(e['n']) for e in left)}; decide them and apply again")
    write_report(folder, job)
    print(f"report: {folder / 'inbox-report.md'}\nok")


def write_report(folder, job):
    """The one message the human gets when the job closes, in Spanish, from the resolved entries."""
    _, found = entries(folder)
    retro = [e for e in found if field(e, "From").endswith("/ retro")]
    promoted = [e for e in found if e["status"].startswith("promoted")]
    dupes = [e for e in found if field(e, "Resolution").startswith("duplicate of")]
    discarded = [e for e in found if e["status"] == "discarded" and e not in dupes]
    out = [f"🏁 #{job['issue']} · {job.get('title', '')}", ""]
    if job.get("pr"):
        out.append(f"PR #{job['pr']} fusionado.")
    out.append(f"Retro: {len(retro)} candidato(s)" + (f" (entradas {', '.join(str(e['n']) for e in retro)})."
                                                    if retro else "."))
    out.append(f"Inbox: {len(found)} entrada(s).")
    if promoted:
        out += ["", "Issues nuevos:"]
        out += [f"- #{e['status'].split('#')[1]} · {field(e, 'Resolution').split(' in ')[-1]} · "
                f"{e['type']}: {field(e, 'What')[:120]}" for e in promoted]
    if dupes:
        out += ["", "Duplicados (comentados en el issue):"]
        out += [f"- entrada {e['n']} → {field(e, 'Resolution').split(' ')[2]}" for e in dupes]
    if discarded:
        out += ["", "Descartadas:"]
        out += [f"- entrada {e['n']}: {field(e, 'Resolution')[:120]}" for e in discarded]
    (folder / "inbox-report.md").write_text("Status: done\n" + "\n".join(out).rstrip() + "\n")


def cmd_check(issue):
    _, folder, _ = find_job(issue)
    left = open_entries(folder)
    if left:
        stop("refused", f"inbox.md has open entries: {', '.join(str(e['n']) for e in left)}")
    print("ok")


if __name__ == "__main__":
    args = sys.argv[1:]
    commands = {"list": cmd_list, "apply": cmd_apply, "check": cmd_check}
    if len(args) == 2 and args[0] in commands and args[1].isdigit():
        commands[args[0]](int(args[1]))
    else:
        print(__doc__.strip())
        sys.exit(1)
