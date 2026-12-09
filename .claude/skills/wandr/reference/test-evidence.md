# Local automated checks

- **Tasks, merges and review refactors:** check the affected tests and applicable workspace lint/typecheck, including consumers of changed shared contracts. For example, for a single web component, run `bun run --cwd apps/web test src/path/to/component.test.tsx`, `bun run --cwd apps/web typecheck` and `bun run lint apps/web/src/path/to/component.tsx`. These runs do not create full-suite evidence.
- **Integrated Build:** install from `bun.lock` (`bun install --frozen-lockfile`), have Chromium and WebKit installed for the web Playwright workspace, and start the local Postgres and S3 test services (`bun run services`). With a clean worktree, run:

  ```sh
  python3 .claude/skills/wandr/scripts/test_evidence.py ensure
  ```

  On a miss, this runs the root typecheck, lint and all workspace tests, rebuilds the SPA, migrates the test DB and runs the root E2E suite (both browser projects). It disables Turbo cache reads and tells Playwright not to reuse another server. A nonzero command or a change in checked inputs during the run records no success.
- **Verify or retry:** `python3 .claude/skills/wandr/scripts/test_evidence.py check` is read-only and never runs the suite. Exit `0` means a match, `3` means no matching evidence, and `1` means an error (e.g. dirty worktree, unavailable tools/services, unreadable or malformed receipt). `ensure` on a match prints `evidence: reused` and runs no suite commands. A new commit, even an empty one, is a miss; returning to the original commit can hit if the rest of the context is unchanged.

The receipt lives under `$(git rev-parse --git-common-dir)/wandr-test-evidence/<full-sha>/`, not in the tree or the job report. It is scoped to the absolute worktree, the exact SHA, runner/suite definition and relevant local inputs. The environment fingerprint covers the forwarded environment (including DB/S3 endpoints), workspace dotenv content, platform, tool/installation metadata, and identity and health of the local Compose services. Use the test endpoints for that Compose project, not a remote or production database. The receipt stores fingerprints, not raw environment values or logs; it is local trusted state, not a signed attestation or a snapshot of mutable service data. Keep the environment stable while running or checking the gate.

A local receipt does not replace GitHub CI, a spec verdict, visual checks, or manual evidence from a physical phone. This workflow does not change the criteria for any of those gates.
