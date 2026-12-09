"""Exercise the evidence CLI against real Git repos and deterministic suite subprocesses."""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("test_evidence.py")
WANDR = SCRIPT.parent.parent


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.repo = self.root / "repo"
        self.bin = self.root / "bin"
        self.repo.mkdir()
        self.bin.mkdir()
        self.log = self.root / "runs"
        self.browsers = self.root / "browsers"
        self.browsers.mkdir()
        (self.browsers / "browser").write_text("original")
        self.env = dict(os.environ, PATH=f"{self.bin}:{os.environ['PATH']}",
                        PLAYWRIGHT_BROWSERS_PATH=str(self.browsers))
        self.tool("bun", f'printf "%s\\n" "$*" >> {self.log}\n')
        self.tool("node", "exit 0\n")
        self.docker("running")
        self.git("init", "-q")
        self.git("config", "user.email", "test@example.invalid")
        self.git("config", "user.name", "Evidence Test")
        (self.repo / "app.txt").write_text("base\n")
        (self.repo / ".gitignore").write_text(".env.local\nnode_modules/\n")
        (self.repo / "node_modules").mkdir()
        (self.repo / "node_modules" / "dependency.js").write_text("original")
        self.commit()

    def tool(self, name, script):
        path = self.bin / name
        path.write_text("#!/bin/sh\n" + script)
        path.chmod(0o755)

    def docker(self, status):
        self.tool("docker", f'''case "$1" in
compose) printf 'postgres-id\\ns3-id\\n';;
inspect) printf '%s\\n' '{{"Id":"postgres-id","Image":"image1","State":{{"Status":"{status}","Health":{{"Status":"healthy"}},"StartedAt":"now"}},"Config":{{"Labels":{{"com.docker.compose.service":"postgres"}}}}}}' '{{"Id":"s3-id","Image":"image2","State":{{"Status":"running","Health":{{"Status":"healthy"}},"StartedAt":"now"}},"Config":{{"Labels":{{"com.docker.compose.service":"s3"}}}}}}';;
*) exit 1;;
esac
''')

    def git(self, *args):
        return subprocess.check_output(("git", *args), cwd=self.repo, text=True).strip()

    def commit(self):
        self.git("add", ".")
        self.git("commit", "-qm", "Fixture")

    def call(self, action, **env):
        return subprocess.run((sys.executable, SCRIPT, action), cwd=self.repo,
                              env=dict(self.env, **env), capture_output=True, text=True)

    def assert_success(self, result):
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def stage(self, skill, *args):
        script = WANDR / "skills" / skill / "scripts" / f"{skill}.py"
        return subprocess.run((sys.executable, script, *args), cwd=self.repo,
                              env=self.env, capture_output=True, text=True)

    def test_retries_reuse_a_successful_full_run(self):
        self.assertNotEqual(self.call("check").returncode, 0)
        self.assert_success(self.call("ensure"))
        recorded = self.log.read_text()
        self.assertIn("run test", recorded)
        self.assertIn("run e2e", recorded)
        self.assertNotIn("--cwd apps/web build", recorded)  # Turbo's E2E task already builds the SPA.
        self.assertIn(self.git("rev-parse", "HEAD"), self.call("check").stdout)
        self.assert_success(self.call("ensure"))
        self.assertEqual(self.log.read_text(), recorded)

    def test_no_reuse_after_even_an_empty_commit(self):
        self.assert_success(self.call("ensure"))
        self.git("commit", "--allow-empty", "-qm", "New commit, same tree")
        self.assertNotEqual(self.call("check").returncode, 0)

    def test_no_reuse_when_suite_definition_changes(self):
        self.assert_success(self.call("ensure"))
        changed = self.root / "changed_runner.py"
        changed.write_text(SCRIPT.read_text().replace('"run", "lint"', '"run", "different-lint"'))
        result = subprocess.run((sys.executable, changed, "check"), cwd=self.repo,
                                env=self.env, capture_output=True, text=True)
        self.assertEqual(result.returncode, 3, result.stdout + result.stderr)

    def test_dirty_tracked_file_refuses_check_and_ensure(self):
        self.assert_success(self.call("ensure"))
        recorded = self.log.read_text()
        (self.repo / "app.txt").write_text("modified\n")
        for action in ("check", "ensure"):
            result = self.call(action)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("dirty", result.stderr)
        self.assertEqual(self.log.read_text(), recorded)

    def test_assume_unchanged_cannot_hide_dirty_inputs(self):
        self.assert_success(self.call("ensure"))
        self.git("update-index", "--assume-unchanged", "app.txt")
        (self.repo / "app.txt").write_text("hidden modification\n")
        self.assertNotEqual(self.call("check").returncode, 0)

    def test_no_reuse_with_different_test_environment(self):
        self.assert_success(self.call("ensure", S3_BUCKET="first"))
        self.assertNotEqual(self.call("check", S3_BUCKET="second").returncode, 0)

    def test_no_reuse_with_changed_local_inputs(self):
        for path in (self.repo / ".env.local", self.repo / "node_modules" / "dependency.js",
                     self.browsers / "browser", self.bin / "node"):
            with self.subTest(path=path):
                self.assert_success(self.call("ensure"))
                path.write_text("changed\n")
                self.assertNotEqual(self.call("check").returncode, 0)

    def test_unavailable_services_refuse_cached_success(self):
        self.assert_success(self.call("ensure"))
        self.docker("exited")
        result = self.call("check")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("postgres", result.stderr)

    def test_no_record_after_suite_failure(self):
        self.tool("bun", '[ "$*" != "run lint" ]\n')
        self.assertNotEqual(self.call("ensure").returncode, 0)
        self.assertFalse(list((self.repo / ".git" / "wandr-test-evidence").rglob("*.json")))

    def test_no_record_if_suite_dirties_worktree(self):
        self.tool("bun", 'if [ "$2" = "e2e" ]; then printf "dirty\\n" > app.txt; fi\n')
        self.assertNotEqual(self.call("ensure").returncode, 0)
        self.assertFalse(list((self.repo / ".git" / "wandr-test-evidence").rglob("*.json")))

    def test_malformed_receipt_is_never_a_hit(self):
        self.assert_success(self.call("ensure"))
        [receipt] = (self.repo / ".git" / "wandr-test-evidence").rglob("*.json")
        receipt.write_text("not JSON")
        self.assertNotEqual(self.call("check").returncode, 0)

    def test_build_ready_requires_full_evidence(self):
        todo = self.root / "todo.md"
        todo.write_text("Status: building\n\n- [x] T1 · Task\n")
        self.assertNotEqual(self.stage("build", "status", self.root, "ready").returncode, 0)
        self.assertTrue(todo.read_text().startswith("Status: building"))
        self.assert_success(self.call("ensure"))
        self.assert_success(self.stage("build", "status", self.root, "ready"))

    def test_verify_cannot_close_after_head_changes(self):
        self.git("update-ref", "refs/remotes/origin/main", "HEAD")
        (self.root / "job.json").write_text(json.dumps({
            "issue": 1, "base": "main", "branch": self.git("branch", "--show-current"),
        }))
        (self.root / "plan.md").write_text("Status: ready\n")
        (self.root / "todo.md").write_text("Status: ready\n\n- [x] T1 · Task\n")
        (self.root / "spec.md").write_text("AC1\n")
        self.assert_success(self.call("ensure"))
        report = self.root / "verification-report.md"
        self.assert_success(self.stage("verify", "begin", self.root))
        with report.open("a") as handle:
            handle.write("\n## Verdicts\n| AC1 | met | Test proof |\n")
        self.git("commit", "--allow-empty", "-qm", "A different HEAD")
        self.assert_success(self.call("ensure"))
        self.assertNotEqual(self.stage("verify", "close", self.root).returncode, 0)
        self.assertTrue(report.read_text().startswith("Status: verifying"))
        self.git("reset", "--hard", "HEAD^")
        self.assert_success(self.stage("verify", "close", self.root))


if __name__ == "__main__":
    unittest.main()
