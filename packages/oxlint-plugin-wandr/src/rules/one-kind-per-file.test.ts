import { describe, it } from 'node:test'
import { RuleTester } from 'oxlint/plugins-dev'
import { oneKindPerFile } from './one-kind-per-file.ts'

RuleTester.describe = describe
RuleTester.it = it

const DIR = '/repo/apps/web/src/features/auth'
const COMPONENT = `${DIR}/credentials-form.tsx`
const HOOK = `${DIR}/use-credentials.ts`
const TYPES = `${DIR}/credentials-form.types.ts`
const UTILS = `${DIR}/credentials-form.utils.ts`
const CONSTANTS = `${DIR}/credentials-form.constants.ts`
const EFFECTS = `${DIR}/session-channel.effects.ts`

const misplaced = (name: string, found: string, kind: string, holds: string, fix: string) => ({
  messageId: 'misplaced',
  data: { name, found, kind, holds, fix },
})
const inComponent = (name: string, found: string, fix: string) =>
  misplaced(name, found, 'component', 'its component', fix)

new RuleTester().run('one-kind-per-file', oneKindPerFile as never, {
  valid: [
    {
      name: 'a component file with its component and imports',
      filename: COMPONENT,
      code: `import type { P } from './credentials-form.types'\nexport const CredentialsForm = (props: P) => <form />`,
    },
    {
      name: 'a component as a function declaration',
      filename: COMPONENT,
      code: `export function CredentialsForm() { return <form /> }`,
    },
    {
      name: 'a component wrapped in memo',
      filename: COMPONENT,
      code: `import { memo } from 'react'\nexport const CredentialsForm = memo(() => <form />)`,
    },
    {
      name: 'a default-exported component',
      filename: COMPONENT,
      code: `export default function CredentialsForm() { return <form /> }`,
    },
    {
      name: 'a component exported by name after it is declared',
      filename: COMPONENT,
      code: `const CredentialsForm = () => <form />\nexport { CredentialsForm }`,
    },
    {
      name: 'a hook file with its hook',
      filename: HOOK,
      code: `export const useCredentials = () => 1`,
    },
    {
      name: 'a hook file with a private helper the hook keeps stable',
      filename: HOOK,
      code: `const subscribe = (f: () => void) => () => {}\nexport const useCredentials = () => subscribe`,
    },
    {
      name: 'a types file with types and interfaces',
      filename: TYPES,
      code: `import type { X } from 'x'\nexport type A = { a: X }\nexport interface B { b: string }\ntype C = A`,
    },
    {
      name: 'a utils file with functions',
      filename: UTILS,
      code: `export const a = (x: number) => x\nexport function b() { return 1 }`,
    },
    {
      name: 'a constants file with const values',
      filename: CONSTANTS,
      code: `export const NAMES = ['email', 'password'] as const\nexport const LIMIT = 3 satisfies number\nconst MAP = { a: 1 }`,
    },
    {
      name: 'an effects file with module state, impure functions and a side effect',
      filename: EFFECTS,
      code: `import { setWorkerUrl } from 'x'\nconst channel = new BroadcastChannel('s')\nlet lastId = 0\nexport const announce = () => channel.postMessage(++lastId)\nsetWorkerUrl('w')`,
    },
  ],
  invalid: [
    {
      name: 'a .ts file named for no kind',
      filename: `${DIR}/resolve-gesture.ts`,
      code: `export const resolveGesture = () => 1`,
      errors: [{ messageId: 'noKind' }],
    },
    {
      name: 'an index file',
      filename: `${DIR}/index.ts`,
      code: `export const a = 1`,
      errors: [{ messageId: 'noKind' }],
    },
    {
      name: 'a type in a component file',
      filename: COMPONENT,
      code: `type P = { a: string }\nexport const CredentialsForm = (p: P) => <form />`,
      errors: [inComponent('P', 'a type', 'credentials-form.types.ts')],
    },
    {
      name: 'an exported interface in a component file',
      filename: COMPONENT,
      code: `export interface P { a: string }\nexport const CredentialsForm = () => <form />`,
      errors: [inComponent('P', 'a type', 'credentials-form.types.ts')],
    },
    {
      name: 'a helper function in a component file',
      filename: COMPONENT,
      code: `const bodyOf = (e: unknown) => e\nexport const CredentialsForm = () => <form />`,
      errors: [inComponent('bodyOf', 'a function', 'credentials-form.utils.ts')],
    },
    {
      name: 'a constant in a component file',
      filename: COMPONENT,
      code: `const fieldNames = ['email'] as const\nexport const CredentialsForm = () => <form />`,
      errors: [inComponent('fieldNames', 'a value', 'credentials-form.constants.ts')],
    },
    {
      name: 'a hook in a component file',
      filename: COMPONENT,
      code: `const useThing = () => 1\nexport const CredentialsForm = () => <form />`,
      errors: [inComponent('useThing', 'a hook', 'use-thing.ts')],
    },
    {
      name: 'a statement in a component file',
      filename: COMPONENT,
      code: `console.log(1)\nexport const CredentialsForm = () => <form />`,
      errors: [inComponent('This statement', 'a statement', 'credentials-form.effects.ts')],
    },
    {
      name: 'a re-export in a component file',
      filename: COMPONENT,
      code: `export { X } from './x'\nexport const CredentialsForm = () => <form />`,
      errors: [inComponent('This statement', 'a statement', 'credentials-form.effects.ts')],
    },
    {
      name: 'an exported helper in a hook file',
      filename: HOOK,
      code: `export const parse = () => 1\nexport const useCredentials = () => parse()`,
      errors: [
        misplaced(
          'parse',
          'a function',
          'hook',
          'its hook and the functions it keeps private',
          'use-credentials.utils.ts',
        ),
      ],
    },
    {
      name: 'a constant in a hook file',
      filename: HOOK,
      code: `export const OFFLINE = 'x'\nexport const useCredentials = () => OFFLINE`,
      errors: [
        misplaced(
          'OFFLINE',
          'a value',
          'hook',
          'its hook and the functions it keeps private',
          'use-credentials.constants.ts',
        ),
      ],
    },
    {
      name: 'a type in a hook file',
      filename: HOOK,
      code: `export type R = number\nexport const useCredentials = (): R => 1`,
      errors: [
        misplaced(
          'R',
          'a type',
          'hook',
          'its hook and the functions it keeps private',
          'use-credentials.types.ts',
        ),
      ],
    },
    {
      name: 'a value in a types file',
      filename: TYPES,
      code: `export const names = ['a'] as const\nexport type Name = (typeof names)[number]`,
      errors: [
        misplaced(
          'names',
          'a value',
          'types',
          'type and interface declarations',
          'credentials-form.constants.ts',
        ),
      ],
    },
    {
      name: 'an enum in a types file',
      filename: TYPES,
      code: `export enum E { A }`,
      errors: [
        misplaced(
          'This statement',
          'a statement',
          'types',
          'type and interface declarations',
          'credentials-form.effects.ts',
        ),
      ],
    },
    {
      name: 'a constant in a utils file',
      filename: UTILS,
      code: `const LIMIT = 3\nexport const over = (n: number) => n > LIMIT`,
      errors: [
        misplaced('LIMIT', 'a value', 'utils', 'pure functions', 'credentials-form.constants.ts'),
      ],
    },
    {
      name: 'a type in a utils file',
      filename: UTILS,
      code: `type Issue = { path: string[] }\nexport const f = (i: Issue) => i`,
      errors: [
        misplaced('Issue', 'a type', 'utils', 'pure functions', 'credentials-form.types.ts'),
      ],
    },
    {
      name: 'a hook in a utils file',
      filename: UTILS,
      code: `export const useX = () => 1`,
      errors: [misplaced('useX', 'a hook', 'utils', 'pure functions', 'use-x.ts')],
    },
    {
      name: 'a type in an effects file',
      filename: EFFECTS,
      code: `export type Message = 'changed'`,
      errors: [
        misplaced(
          'Message',
          'a type',
          'effects',
          'impure functions, module state and side effects',
          'session-channel.types.ts',
        ),
      ],
    },
    {
      name: 'a hook in an effects file',
      filename: EFFECTS,
      code: `export const useChannel = () => 1`,
      errors: [
        misplaced(
          'useChannel',
          'a hook',
          'effects',
          'impure functions, module state and side effects',
          'use-channel.ts',
        ),
      ],
    },
    {
      name: 'module state in a component file',
      filename: COMPONENT,
      code: `let lastId = 0\nexport const CredentialsForm = () => <form />`,
      errors: [inComponent('lastId', 'module state', 'credentials-form.effects.ts')],
    },
    {
      name: 'a function in a constants file',
      filename: CONSTANTS,
      code: `export const make = () => 1`,
      errors: [
        misplaced(
          'make',
          'a function',
          'constants',
          'const values that are not functions',
          'credentials-form.utils.ts',
        ),
      ],
    },
    {
      name: 'a let in a constants file',
      filename: CONSTANTS,
      code: `export let count = 0`,
      errors: [
        misplaced(
          'count',
          'module state',
          'constants',
          'const values that are not functions',
          'credentials-form.effects.ts',
        ),
      ],
    },
  ],
})
