---
name: hello
description: Sample skill that shows how the wandr plugin namespaces skills. Replies with a short greeting and confirms the /wandr:hello invocation worked.
disable-model-invocation: true
---

# Hello

Sample skill. It exists only to show the layout of the project-local `wandr` plugin.

When invoked, reply with one line: `wandr plugin loaded: /wandr:hello`.

## Adding a real skill

1. Create `.claude/skills/wandr/skills/<name>/SKILL.md` with `name: <name>` in the frontmatter.
2. Run `/reload-plugins` or start a new session.
3. Invoke it as `/wandr:<name>`.

Delete this sample once the plugin has a real skill.
