#!/usr/bin/env python3
"""Wandr's local automated gate: ensure (run on miss) or check (read only)."""

import argparse
import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

# Turbo's web e2e task already depends on build. Disable cache reads so the
# SPA and suite are run against this checkout instead of restored results.
TURBO = ("--cache=local:,remote:", "--env-mode=loose")
PASSTHROUGH = {
    "PATH", "HOME", "USERPROFILE", "TMPDIR", "TMP", "TEMP", "LANG", "TZ",
    "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "DATABASE_URL", "PLAYWRIGHT_BROWSERS_PATH",
    "DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_CONFIG", "COMPOSE_FILE", "COMPOSE_PROJECT_NAME",
}
SUITE = (
    ("bun", "run", "typecheck", *TURBO),
    ("bun", "run", "lint"),
    ("bun", "run", "test", *TURBO),
    ("bun", "run", "--cwd", "apps/api", "db:migrate:test"),
    ("bun", "run", "e2e", *TURBO),
)


def encode(data):
    return json.dumps(data, sort_keys=True, separators=(",", ":")).encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def output(command, env):
    return subprocess.check_output(command, env=env, timeout=30).rstrip(b"\n")


def git(env, *args):
    return output(("git", "--no-optional-locks", "-c", "core.fsmonitor=false",
                   "-c", "core.ignoreStat=false", "-c", "core.fileMode=true", *args), env)


def suite_env():
    return {**{k: v for k, v in os.environ.items()
               if k in PASSTHROUGH or k.startswith(("LC_", "S3_", "VITE_"))},
            "CI": "1", "TURBO_TELEMETRY_DISABLED": "1", "DO_NOT_TRACK": "1"}


def signature(path, *, follow=False):
    stat = path.stat(follow_symlinks=follow)
    return (stat.st_dev, stat.st_ino, stat.st_mode, stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns)


def inventory(root, ignored=()):
    """Fingerprint installations without reading gigabytes on a cache hit."""
    def scan_error(error):
        raise error

    h = hashlib.sha256()
    for directory, dirs, files in os.walk(root.resolve(strict=True), onerror=scan_error):
        dirs[:] = sorted(set(dirs) - set(ignored))
        for name in sorted(dirs + files):
            path = Path(directory) / name
            link = os.readlink(path) if path.is_symlink() else None
            # Own directory mtimes can change when ignored caches are written.
            stamp = signature(path) if link is not None or not path.is_dir() else None
            h.update(encode((str(path), stamp, link)))
    return h.hexdigest()


def service_identity(env):
    services = ("postgres", "s3")
    ids = output(("docker", "compose", "ps", "-q", *services), env).decode().splitlines()
    if len(ids) != len(services):
        raise ValueError("start healthy local Postgres and S3 with bun run services")
    snapshots = {}
    for line in output(("docker", "inspect", "--format", "{{json .}}", *ids), env).splitlines():
        container = json.loads(line)
        state = container["State"]
        service = container["Config"]["Labels"]["com.docker.compose.service"]
        if state["Status"] != "running" or state["Health"]["Status"] != "healthy":
            raise ValueError(f"local {service} container is not healthy")
        snapshots[service] = (container["Id"], container["Image"], state["StartedAt"])
    if set(snapshots) != set(services):
        raise ValueError("expected local Postgres and S3 Compose services")
    return snapshots


def environment(root, env):
    tools = {}
    for name in ("bun", "node", "docker"):
        tool = shutil.which(name, path=env.get("PATH", os.defpath))
        if not tool:
            raise ValueError(f"{name} not found on PATH")
        path = Path(tool).resolve(strict=True)
        tools[name] = (str(path), signature(path, follow=True))
    workspaces = [root, *sorted(root.glob("apps/*")), *sorted(root.glob("packages/*"))]
    local = {}
    for directory in workspaces:
        if directory != root and not (directory / "package.json").is_file():
            continue
        settings = {p.name: digest(p.read_bytes()) for p in directory.glob(".env*") if p.is_file()}
        deps = directory / "node_modules"
        local[str(directory)] = (settings, inventory(deps, (".cache", ".vite", ".vite-temp"))
                                 if directory == root or deps.exists() else None)
    home = Path(env.get("HOME", str(Path.home())))
    default_cache = (home / "Library" / "Caches" if sys.platform == "darwin"
                     else Path(env.get("XDG_CACHE_HOME", str(home / ".cache"))))
    browsers = env.get("PLAYWRIGHT_BROWSERS_PATH") or str(default_cache / "ms-playwright")
    if browsers != "0" and not Path(browsers).is_absolute():
        raise ValueError("PLAYWRIGHT_BROWSERS_PATH must be absolute or 0")
    browser_stamp = None if browsers == "0" else inventory(Path(browsers), (".links",))
    return digest(encode((platform.uname(), env, tools, local, browser_stamp, service_identity(env))))


def identity(root, env):
    sha = git(env, "rev-parse", "--verify", "HEAD^{commit}").decode()
    if not re.fullmatch(r"[a-f0-9]{40}|[a-f0-9]{64}", sha):
        raise ValueError("expected a full Git commit ID")
    entries = git(env, "ls-files", "-v", "-z").split(b"\0")
    if any(entry and entry[:2] != b"H " for entry in entries):
        raise ValueError("index contains hidden or unresolved entries")
    if git(env, "status", "--porcelain=v1", "-z", "--untracked-files=all", "--ignore-submodules=none"):
        raise ValueError("worktree is dirty; commit or remove changes before using local evidence")
    suite = digest(Path(__file__).read_bytes() + encode(SUITE))
    return {"commit": sha, "suite": suite, "worktree": str(root),
            "environment": environment(root, env)}


def existing(path, key):
    try:
        data = json.loads(path.read_bytes())
    except FileNotFoundError:
        return False
    if not isinstance(data, dict) or set(data) != {"identity", "finished_at"} or data["identity"] != key:
        raise ValueError("invalid local evidence record")
    datetime.fromisoformat(data["finished_at"])
    return True


def record(path, key):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    data = {"identity": key, "finished_at": datetime.now(timezone.utc).isoformat()}
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as output:
        tmp = Path(output.name)
        try:
            output.write(encode(data) + b"\n")
            output.flush()
            os.fsync(output.fileno())
            output.close()
            tmp.replace(path)
        finally:
            tmp.unlink(missing_ok=True)


def run(action, expected=None):
    env = suite_env()
    root = Path(os.fsdecode(git(env, "rev-parse", "--show-toplevel")))
    os.chdir(root)
    key = identity(root, env)
    if expected is not None and key["commit"] != expected:
        raise ValueError("HEAD is not the commit being verified")
    common = Path(os.fsdecode(git(env, "rev-parse", "--path-format=absolute", "--git-common-dir")))
    path = common / "wandr-test-evidence" / key["commit"] / f"{digest(encode(key))}.json"
    if existing(path, key):
        print(f"evidence: reused {key['commit']} · {path}")
        return 0
    if action == "check":
        print(f"evidence: missing {key['commit']}")
        return 3
    for command in SUITE:
        print(f"suite: {' '.join(command)}", flush=True)
        subprocess.run(command, check=True, env=env)
    if identity(root, env) != key:
        raise ValueError("identity changed during the suite; no evidence recorded")
    record(path, key)
    print(f"evidence: ran {key['commit']} · {path}")
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("ensure", "check"))
    parser.add_argument("--commit", help="require HEAD to match this full commit ID")
    args = parser.parse_args()
    try:
        return run(args.action, args.commit)
    except (OSError, ValueError, TypeError, KeyError, subprocess.SubprocessError) as error:
        print(f"evidence: refused: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
