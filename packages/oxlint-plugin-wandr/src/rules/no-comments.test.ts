import { describe, it } from 'node:test'
import { RuleTester } from 'oxlint/plugins-dev'
import { noComments } from './no-comments.ts'

RuleTester.describe = describe
RuleTester.it = it

const FILE = '/repo/apps/web/src/features/walk/walk-screen.tsx'
const TS = '/repo/apps/api/src/auth/session.ts'
const comment = [{ messageId: 'comment' }]

new RuleTester().run('no-comments', noComments as never, {
  valid: [
    { name: 'code without comments', filename: TS, code: `export const a = 1` },
    {
      name: 'a URL inside a string is not a comment',
      filename: TS,
      code: `export const url = 'https://example.com/a//b'`,
    },
    {
      name: 'an oxlint directive',
      filename: TS,
      code: `// oxlint-disable-next-line no-console\nconsole.log(1)`,
    },
    {
      name: 'an eslint directive',
      filename: TS,
      code: `/* eslint-disable no-console */\nconsole.log(1)`,
    },
    {
      name: '@ts-expect-error',
      filename: TS,
      code: `// @ts-expect-error the value is a string\nexport const n: number = 'a'`,
    },
    {
      name: 'a vitest environment',
      filename: '/repo/apps/web/src/lib/a.test.ts',
      code: `// @vitest-environment node\nexport {}`,
    },
    {
      name: 'a triple-slash reference',
      filename: TS,
      code: `/// <reference types="vite/client" />\nexport {}`,
    },
    {
      name: 'a pure annotation',
      filename: TS,
      code: `export const a = /* @__PURE__ */ Object.freeze({})`,
    },
    {
      name: 'a coverage directive',
      filename: TS,
      code: `/* c8 ignore next */\nexport const a = 1`,
    },
    { name: 'a license block', filename: TS, code: `/*! Copyright Example */\nexport {}` },
    { name: 'an SPDX header', filename: TS, code: `// SPDX-License-Identifier: MIT\nexport {}` },
    { name: 'a shebang', filename: TS, code: `#!/usr/bin/env bun\nexport {}` },
    {
      name: 'a file at its baseline',
      filename: TS,
      code: `// one\n// two\nexport {}`,
      options: [{ baseline: { 'apps/api/src/auth/session.ts': 2 } }],
    },
  ],
  invalid: [
    { name: 'a line comment', filename: TS, code: `// does a thing\nexport {}`, errors: comment },
    {
      name: 'a block comment',
      filename: TS,
      code: `/* does a thing */\nexport {}`,
      errors: comment,
    },
    {
      name: 'a JSDoc comment',
      filename: TS,
      code: `/** Adds one. */\nexport const inc = (n: number) => n + 1`,
      errors: comment,
    },
    {
      name: 'a trailing comment',
      filename: TS,
      code: `export const a = 1 // one`,
      errors: comment,
    },
    {
      name: 'a JSX comment',
      filename: FILE,
      code: `export const A = () => <div>{/* the title */}</div>`,
      errors: comment,
    },
    {
      name: 'a reference comment',
      filename: TS,
      code: `// Why: DEC-API-004\nexport {}`,
      errors: comment,
    },
    {
      name: '@ts-ignore is not an allowed directive',
      filename: TS,
      code: `// @ts-ignore\nexport const n: number = 'a'`,
      errors: comment,
    },
    {
      name: 'a directive mentioned mid-sentence',
      filename: TS,
      code: `// we could add oxlint-disable here\nexport {}`,
      errors: comment,
    },
    {
      name: 'a comment beside a directive',
      filename: TS,
      code: `// the target origin does not apply\n// oxlint-disable-next-line no-console\nconsole.log(1)`,
      errors: comment,
    },
    {
      name: 'a file over its baseline',
      filename: TS,
      code: `// one\n// two\n// three\nexport {}`,
      options: [{ baseline: { 'apps/api/src/auth/session.ts': 2 } }],
      errors: comment,
    },
    {
      name: 'a file under its baseline',
      filename: TS,
      code: `// one\nexport {}`,
      options: [{ baseline: { 'apps/api/src/auth/session.ts': 2 } }],
      errors: [{ messageId: 'stale', data: { count: '1', baseline: '2' } }],
    },
    {
      name: 'a baseline for another file does not apply',
      filename: TS,
      code: `// one\nexport {}`,
      options: [{ baseline: { 'apps/api/src/auth/cookie.ts': 1 } }],
      errors: comment,
    },
  ],
})
