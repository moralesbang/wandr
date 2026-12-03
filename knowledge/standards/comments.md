# Comments

## Purpose

Code carries the what; [ADRs](../../docs/adr/) carry the why, when the why is worth keeping. A comment drifts from the code it describes without anyone noticing, so the code holds none.

## Scope

Applies to every tracked file that can hold a comment: source, tests, styles, HTML, shell scripts, Dockerfiles, Compose and CI files. Generated files are out of scope (`*.gen.ts`, `apps/api/drizzle/**`, `apps/api/openapi.json`).

**MUST**, **MUST NOT**, **SHOULD** and **MAY** follow RFC 2119.

## Rules

### CMT-001 — Comments are banned, except tool directives and licenses

A file MUST NOT hold a comment, except:

- **Directive**: a line a tool reads, such as `oxlint-disable-next-line <rule>`, `@ts-expect-error`, `@vitest-environment node`, `/// <reference …>` or a shebang.
- **License**: a notice a third-party license requires to travel with the file.

What a line, block, function or test does is read from the code itself: names, types, extracted functions, constants and test titles. When code needs a sentence to be understood, rename or extract until it doesn't. A reason that passes the [ADR bar](../../docs/06-sdlc.md#adrs) is written as an ADR in `docs/adr/`; any other reason is left out.

Enforced by `wandr/no-comments` in JavaScript and TypeScript, with a baseline in `.oxlintrc.json` that only goes down. The `/delete-comment` skill clears what remains.
