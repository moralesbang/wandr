import { describe, it } from 'node:test'
import { RuleTester } from 'oxlint/plugins-dev'
import { pureUtils } from './pure-utils.ts'

RuleTester.describe = describe
RuleTester.it = it

const FILE = '/repo/apps/web/src/features/walk/route-edits.utils.ts'
const impure = (what: string) => [{ messageId: 'impure', data: { what } }]

new RuleTester().run('pure-utils', pureUtils as never, {
  valid: [
    {
      name: 'a pure function',
      filename: FILE,
      code: `export const add = (a: number, b: number) => a + b`,
    },
    {
      name: 'a date built from an argument',
      filename: FILE,
      code: `export const day = (iso: string) => new Date(iso).getUTCDate()`,
    },
    {
      name: 'a property that shares a global name',
      filename: FILE,
      code: `export const f = (x: { window: number; document: string }) => x.window + x.document`,
    },
    {
      name: 'a function whose name starts with "use" but is not a hook',
      filename: FILE,
      code: `const user = (x: number) => x\nexport const f = () => user(1)`,
    },
    {
      name: 'a type-only import from a package',
      filename: FILE,
      code: `import type { Walk } from '@wandr/contract'`,
    },
    {
      name: 'a component file may use React',
      filename: '/repo/apps/web/src/features/walk/map-editor.tsx',
      code: `import { useState } from 'react'\nconst a = window.innerWidth`,
    },
  ],
  invalid: [
    {
      name: 'React',
      filename: FILE,
      code: `import { useMemo } from 'react'`,
      errors: [{ messageId: 'react', data: { source: 'react' } }],
    },
    {
      name: 'React DOM',
      filename: FILE,
      code: `import { flushSync } from 'react-dom'`,
      errors: [{ messageId: 'react', data: { source: 'react-dom' } }],
    },
    {
      name: 'a hook call',
      filename: FILE,
      code: `export const f = () => useOnline()`,
      errors: [{ messageId: 'hook', data: { name: 'useOnline' } }],
    },
    {
      name: 'window',
      filename: FILE,
      code: `export const w = () => window.innerWidth`,
      errors: impure('window'),
    },
    {
      name: 'document',
      filename: FILE,
      code: `export const t = () => document.title`,
      errors: impure('document'),
    },
    {
      name: 'navigator',
      filename: FILE,
      code: `export const on = () => navigator.onLine`,
      errors: impure('navigator'),
    },
    {
      name: 'localStorage',
      filename: FILE,
      code: `export const get = (k: string) => localStorage.getItem(k)`,
      errors: impure('localStorage'),
    },
    {
      name: 'fetch',
      filename: FILE,
      code: `export const get = () => fetch('/x')`,
      errors: impure('fetch()'),
    },
    {
      name: 'addEventListener',
      filename: FILE,
      code: `export const on = (f: () => void) => addEventListener('online', f)`,
      errors: impure('addEventListener()'),
    },
    {
      name: 'Date.now',
      filename: FILE,
      code: `export const now = () => Date.now()`,
      errors: impure('Date.now()'),
    },
    {
      name: 'new Date without an argument',
      filename: FILE,
      code: `export const today = () => new Date()`,
      errors: impure('new Date() without an argument'),
    },
    {
      name: 'Math.random',
      filename: FILE,
      code: `export const pick = () => Math.random()`,
      errors: impure('Math.random()'),
    },
    {
      name: 'crypto',
      filename: FILE,
      code: `export const id = () => crypto.randomUUID()`,
      errors: impure('crypto'),
    },
  ],
})
