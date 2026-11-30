# Comments

## Purpose

Code carries the what; documents carry the why. A comment is a pointer from a line of code to the document that says why it is written that way, so every reason is written once, found in one place and reviewed with the decisions around it.

## Scope

Applies to every tracked file that can hold a comment: source, tests, styles, HTML, shell scripts, Dockerfiles, Compose and CI files. Generated files are out of scope (`*.gen.ts`, `apps/api/drizzle/**`, `apps/api/openapi.json`).

**MUST**, **MUST NOT**, **SHOULD** and **MAY** follow RFC 2119.

## Rules

### CMT-001 — Code says what it does

What a line, block, function or test does MUST be readable from the code itself: names, types, extracted functions, constants and test titles. When code needs a sentence to be understood, rename or extract until it doesn't.

### CMT-002 — A comment is a reference, a directive or a license

A comment MUST take one of these forms, in the file type's comment syntax (`//`, `/* */`, `{/* */}`, `#`, `<!-- -->`):

- **Reference**: `Why:` followed by one or more IDs, comma-separated, and nothing else.

  | ID | Resolves to |
  | --- | --- |
  | `DEC-WEB-004` | A heading in [`docs/decisions/`](../../docs/decisions/README.md) |
  | `WEB-011`, `DL-002`, `API-011` | A rule heading in `knowledge/standards/` |
  | `SPEC-auth-screens D5` | A decision heading in `spec/SPEC-auth-screens.md` |
  | `architecture §9`, `architecture §5.1` | A section of [`docs/05-architecture.md`](../../docs/05-architecture.md) |
  | `#33 AC4` | An acceptance criterion in that GitHub issue |

- **Directive**: a line a tool reads, such as `oxlint-disable-next-line <rule>`, `@ts-expect-error`, `@vitest-environment node` or a shebang. A disabled rule's reason (WS-007) is a reference on the line above the directive.
- **License**: a notice a third-party license requires to travel with the file.

```ts
// Why: SPEC-accounts-sessions D4
export const signOut = async (token: string) => {
```

### CMT-003 — A reason gets one home

Before writing a reference, look for the reason in `docs/05-architecture.md`, the spec and the standards, and point there. A reason none of them hold gets a new entry in `docs/decisions/` written in the same change, following its [README](../../docs/decisions/README.md).

### CMT-004 — References and entries stay connected

Every ID a reference names MUST resolve when the change is committed. A change that removes the last reference to a `DEC-` entry MUST remove the entry too, and a change that alters what an entry explains MUST update the entry.

#### Rationale

A comment that narrates code drifts from it silently, and one that holds its own reason scatters the project's decisions across files no one reviews together. Forms CMT-002 and CMT-004 are mechanical, so a script can check them; CMT-001 and CMT-003 are checked in review.
