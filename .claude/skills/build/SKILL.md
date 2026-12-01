---
name: build
description: agent-skills' /build with auto as the default mode. Plans if needed, takes one approval, and builds every task. `/build next` builds only the next task.
disable-model-invocation: true
argument-hint: "[next]"
---

# Build

This project's `/build` is agent-skills' `/build`, but it runs in `auto` mode unless told otherwise. The plugin's command file is the source of truth. This skill only picks the mode.

1. Find the plugin's install path:

   ```bash
   jq -r '.plugins["agent-skills@addy-agent-skills"][].installPath' ~/.claude/plugins/installed_plugins.json | sort -uV | tail -1
   ```

   Read `<installPath>/.claude/commands/build.md`. If the plugin isn't installed, stop and tell the user.

2. Follow that file in full and pick its mode from the arguments `$ARGUMENTS`:
   - with no arguments, use `auto`
   - with `next`, use the default mode, which builds a single task

3. After the file's closing summary, name the next step: `/preship`.
