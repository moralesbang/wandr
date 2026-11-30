import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'
import { RuleTester } from 'oxlint/plugins-dev'
import { ownedFilesPrivate } from './owned-files-private.ts'

RuleTester.describe = describe
RuleTester.it = it

// The rule asks the file system whether <name>.tsx sits beside the imported file, so the tests
// lay out a small src/ to ask about.
const SRC = path.join(mkdtempSync(path.join(tmpdir(), 'owned-files-')), 'apps/web/src')
const AUTH = path.join(SRC, 'features/auth')
mkdirSync(AUTH, { recursive: true })
mkdirSync(path.join(SRC, 'lib'), { recursive: true })
for (const file of ['credentials-form.tsx', 'credentials-form.utils.ts', 'credentials.utils.ts']) {
  writeFileSync(path.join(AUTH, file), '')
}

const at = (file: string) => path.join(AUTH, file)
const owned = (kind: string) => [
  {
    messageId: 'owned',
    data: { target: `credentials-form.${kind}.ts`, owner: 'credentials-form' },
  },
]

new RuleTester().run('owned-files-private', ownedFilesPrivate as never, {
  valid: [
    {
      name: 'the owner imports its utils',
      filename: at('credentials-form.tsx'),
      code: `import { bodyOf } from './credentials-form.utils'`,
    },
    {
      name: "the owner's utils import its types",
      filename: at('credentials-form.utils.ts'),
      code: `import type { Issue } from './credentials-form.types'`,
    },
    {
      name: "the owner's test",
      filename: at('credentials-form.utils.test.ts'),
      code: `import { bodyOf } from './credentials-form.utils'`,
    },
    {
      name: 'a file shared within the feature',
      filename: at('sign-in-screen.tsx'),
      code: `import { bodyOf } from './credentials.utils'`,
    },
    {
      name: 'a component, imported from its .tsx',
      filename: at('sign-in-screen.tsx'),
      code: `import { CredentialsForm } from './credentials-form'`,
    },
    {
      name: 'a suffixed file with no component beside it, through the alias',
      filename: path.join(SRC, 'lib/x.ts'),
      code: `import { bodyOf } from '@/features/auth/credentials.utils'`,
    },
    { name: 'a package', filename: at('sign-in-screen.tsx'), code: `import { z } from 'zod'` },
  ],
  invalid: [
    {
      name: "another component imports the owner's utils",
      filename: at('sign-in-screen.tsx'),
      code: `import { bodyOf } from './credentials-form.utils'`,
      errors: owned('utils'),
    },
    {
      name: 'a file whose name only starts like the owner',
      filename: at('credentials-form-footer.tsx'),
      code: `import { LIMIT } from './credentials-form.constants'`,
      errors: owned('constants'),
    },
    {
      name: 'a type-only import, with the extension',
      filename: at('sign-up-screen.tsx'),
      code: `import type { Issue } from './credentials-form.types.ts'`,
      errors: owned('types'),
    },
    {
      name: 'through the alias, from another folder',
      filename: path.join(SRC, 'lib/x.ts'),
      code: `import { bodyOf } from '@/features/auth/credentials-form.utils'`,
      errors: owned('utils'),
    },
    {
      name: 'a same-named file in another folder',
      filename: path.join(SRC, 'lib/credentials-form.tsx'),
      code: `import { bodyOf } from '../features/auth/credentials-form.utils'`,
      errors: owned('utils'),
    },
    {
      name: "another component imports the owner's effects",
      filename: at('sign-in-screen.tsx'),
      code: `import { start } from './credentials-form.effects'`,
      errors: owned('effects'),
    },
    {
      name: 'a re-export',
      filename: at('sign-in-screen.tsx'),
      code: `export { bodyOf } from './credentials-form.utils'`,
      errors: owned('utils'),
    },
    {
      name: 'a dynamic import',
      filename: at('sign-in-screen.tsx'),
      code: `const m = import('./credentials-form.utils')`,
      errors: owned('utils'),
    },
  ],
})
