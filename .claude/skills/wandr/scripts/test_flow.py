import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


spec = importlib.util.spec_from_file_location("flow", Path(__file__).with_name("flow.py"))
flow = importlib.util.module_from_spec(spec)
spec.loader.exec_module(flow)


class RouteTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.worktree = self.root / "worktree"
        self.worktree.mkdir()
        self.job = self.root / ".jobs/42-feature"
        self.job.mkdir(parents=True)
        self.data = {"issue": 42, "branch": "feat/42-feature", "worktree": str(self.worktree)}
        self.write_job()

    def write_job(self):
        (self.job / "job.json").write_text(json.dumps(self.data))

    def artifact(self, name, state, body=""):
        (self.job / name).write_text(f"Status: {state}\n{body}")

    def route(self):
        kind, value, _ = flow.next_step(self.root, 42)
        return kind, value

    def test_moves_through_approval_gates_and_build(self):
        self.assertEqual(self.route(), ("stage", "spec"))
        self.artifact("spec.md", "needs-approval")
        self.assertEqual(self.route(), ("gate", "spec:needs-approval"))
        self.artifact("spec.md", "ready")
        self.assertEqual(self.route(), ("stage", "plan"))
        self.artifact("plan.md", "needs-approval")
        self.assertEqual(self.route(), ("gate", "plan:needs-approval"))
        self.artifact("plan.md", "ready")
        self.assertEqual(self.route(), ("stage", "build"))
        self.artifact("todo.md", "needs-you")
        self.assertEqual(self.route(), ("gate", "build:needs-you"))
        self.artifact("todo.md", "ready")
        self.assertEqual(self.route(), ("stage", "verify"))

    def test_one_shot_returns_to_ship_only_after_all_fixes(self):
        self.artifact("spec.md", "ready")
        self.artifact("plan.md", "ready")
        self.artifact("todo.md", "ready")
        self.artifact("verification-report.md", "fixes-needed")
        self.assertEqual(self.route(), ("stage", "build"))
        self.artifact("todo.md", "building", "- [ ] F1 · Fix it\n")
        self.assertEqual(self.route(), ("stage", "build"))
        self.artifact("todo.md", "ready", "- [x] F1 · Fix it\n")
        self.assertEqual(self.route(), ("stage", "ship"))

    def test_pr_review_is_a_human_gate(self):
        self.artifact("spec.md", "ready")
        self.artifact("plan.md", "ready")
        self.artifact("todo.md", "ready")
        self.artifact("verification-report.md", "passed")
        self.data["pr"] = 77
        self.write_job()
        with patch.object(flow, "pr_state", return_value={"state": "OPEN", "isDraft": False}):
            self.assertEqual(self.route(), ("gate", "pr:ready-for-review"))

    def test_clear_resumes_the_only_open_job_without_issue_argument(self):
        with patch.object(flow, "git", return_value="main"):
            self.assertEqual(flow.infer_issue(self.root), 42)

    def test_clear_uses_current_branch_when_several_jobs_are_open(self):
        other = self.root / ".jobs/43-other"
        other.mkdir()
        (other / "job.json").write_text(json.dumps({"issue": 43, "branch": "feat/43-other"}))
        with patch.object(flow, "git", return_value="feat/42-feature"):
            self.assertEqual(flow.infer_issue(self.root), 42)
        with patch.object(flow, "git", return_value="main"):
            with self.assertRaisesRegex(RuntimeError, "pass its issue number"):
                flow.infer_issue(self.root)


if __name__ == "__main__":
    unittest.main()
