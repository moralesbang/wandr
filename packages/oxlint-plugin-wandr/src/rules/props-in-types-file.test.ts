import { describe, it } from 'node:test'
import { RuleTester } from 'oxlint/plugins-dev'
import { propsInTypesFile } from './props-in-types-file.ts'

RuleTester.describe = describe
RuleTester.it = it

const FILE = '/repo/apps/web/src/api/query-provider.tsx'
const inline = {
  messageId: 'inlineProps',
  data: { name: 'QueryProvider', file: 'query-provider.types.ts' },
}

new RuleTester().run('props-in-types-file', propsInTypesFile as never, {
  valid: [
    {
      name: 'props from a types file',
      filename: FILE,
      code: `import type { QueryProviderProps } from './query-provider.types'\nexport const QueryProvider = ({ children }: QueryProviderProps) => <>{children}</>`,
    },
    {
      name: 'a component without props',
      filename: FILE,
      code: `export const QueryProvider = () => <div />`,
    },
    {
      name: 'a named type combined with a library type',
      filename: FILE,
      code: `export const QueryProvider = (props: React.ComponentProps<'div'> & QueryProviderProps) => <div />`,
    },
    {
      name: 'an inline object type in a callback inside the component',
      filename: FILE,
      code: `export const QueryProvider = () => { const f = (x: { a: 1 }) => x; return <div /> }`,
    },
    {
      name: 'an inline object type in a utils file',
      filename: '/repo/apps/web/src/api/x.utils.ts',
      code: `export const Make = (x: { a: 1 }) => x`,
    },
  ],
  invalid: [
    {
      name: 'inline props on a destructured parameter',
      filename: FILE,
      code: `export const QueryProvider = ({ children }: { children: ReactNode }) => <>{children}</>`,
      errors: [inline],
    },
    {
      name: 'inline props on a named parameter',
      filename: FILE,
      code: `export const QueryProvider = (props: { children: ReactNode }) => <div />`,
      errors: [inline],
    },
    {
      name: 'inline props combined with a library type',
      filename: FILE,
      code: `export const QueryProvider = (props: React.ComponentProps<'div'> & { open: boolean }) => <div />`,
      errors: [inline],
    },
    {
      name: 'inline props on a function declaration',
      filename: FILE,
      code: `export function QueryProvider({ a }: { a: string }) { return <div /> }`,
      errors: [inline],
    },
    {
      name: 'inline props on an unexported component',
      filename: FILE,
      code: `const QueryProvider = function ({ a }: { a: string }) { return <div /> }`,
      errors: [inline],
    },
  ],
})
