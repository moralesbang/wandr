---
name: adr
description: Write an architecture decision record in docs/adr/. Use when a decision is marked ADR candidate, or when a reason found in the code passes the ADR bar.
---

1. **Bar.** The decision is **hard to reverse**, **surprising without context** and **the result of a real trade-off**. When one of the three is missing, write no ADR and tell the caller which one. Done when all three hold.

2. **Number.** The next free number in `docs/adr/`, four digits. It is provisional: Ship renumbers it on a clash with `main`.

3. **Write** `docs/adr/NNNN-slug.md`, the slug being the title in kebab case:

   ```markdown
   # <The decision, stated as a fact>

   <One to three sentences: the context, the decision and why.>

   ## Considered Options

   - **<Option>.** <Why it lost.>

   ## Consequences

   <What the decision makes easy, hard or necessary.>
   ```

   Both sections are optional: keep them only when they say something the paragraph doesn't. The file holds the title, the paragraph and those sections, and nothing more.

4. **Supersede.** When the decision replaces an older ADR, list the old one under Considered Options with why it lost, and delete the old file.

Done when the file reads on its own to someone who never saw the code, the issue or the conversation. Commit with `commit-name`, as `docs(adr): …`; a renumbering commit takes the same type and scope.
