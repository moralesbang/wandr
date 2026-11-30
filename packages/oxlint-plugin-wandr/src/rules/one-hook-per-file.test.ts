import { describe, it } from 'node:test'
import { RuleTester } from 'oxlint/plugins-dev'
import { oneHookPerFile } from './one-hook-per-file.ts'

RuleTester.describe = describe
RuleTester.it = it

const FILE = '/repo/apps/web/src/lib/hooks/use-online.ts'

new RuleTester().run('one-hook-per-file', oneHookPerFile as never, {
  valid: [
    {
      name: 'one hook named after the file',
      filename: FILE,
      code: `export const useOnline = () => true`,
    },
    {
      name: 'a hook with a private helper',
      filename: FILE,
      code: `const subscribe = () => () => {}\nexport function useOnline() { return subscribe }`,
    },
    {
      name: 'a hook that calls other hooks',
      filename: FILE,
      code: `import { useState } from 'react'\nexport const useOnline = () => useState(true)[0]`,
    },
    {
      name: 'a file whose name only looks like a hook',
      filename: '/repo/apps/web/src/lib/user-name.utils.ts',
      code: `export const useA = () => 1\nexport const useB = () => 2`,
    },
  ],
  invalid: [
    {
      name: 'two hooks',
      filename: FILE,
      code: `export const useOnline = () => true\nexport const useFailedOffline = () => false`,
      errors: [
        { messageId: 'another', data: { name: 'useFailedOffline', file: 'use-failed-offline.ts' } },
      ],
    },
    {
      name: 'one hook not named after the file',
      filename: FILE,
      code: `export const useConnection = () => true`,
      errors: [
        {
          messageId: 'misnamed',
          data: { file: 'use-online.ts', name: 'useConnection', expected: 'useOnline' },
        },
      ],
    },
    {
      name: 'no hook at all',
      filename: FILE,
      code: `export const online = () => true`,
      errors: [{ messageId: 'none', data: { file: 'use-online.ts', expected: 'useOnline' } }],
    },
  ],
})
