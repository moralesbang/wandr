import { describe, it } from 'node:test'
import { RuleTester } from 'oxlint/plugins-dev'
import { oneComponentPerFile } from './one-component-per-file.ts'

RuleTester.describe = describe
RuleTester.it = it

const FILE = '/repo/apps/web/src/features/auth/credentials-form.tsx'

new RuleTester().run('one-component-per-file', oneComponentPerFile as never, {
  valid: [
    {
      name: 'one component named after the file',
      filename: FILE,
      code: `export const CredentialsForm = () => <form />`,
    },
    {
      name: 'a function declaration',
      filename: FILE,
      code: `export function CredentialsForm() { return <form /> }`,
    },
    {
      name: 'a component that defines no other at the top level',
      filename: FILE,
      code: `export const CredentialsForm = () => { const render = () => <i />; return <form>{render()}</form> }`,
    },
    {
      name: 'a file name with digits',
      filename: '/repo/apps/web/src/features/x/step-2.tsx',
      code: `export const Step2 = () => <div />`,
    },
    {
      name: 'a .ts file is not a component file',
      filename: '/repo/apps/web/src/features/auth/x.utils.ts',
      code: `export const A = () => 1\nexport const B = () => 2`,
    },
  ],
  invalid: [
    {
      name: 'two components',
      filename: FILE,
      code: `const CredentialField = () => <input />\nexport const CredentialsForm = () => <form />`,
      errors: [
        { messageId: 'another', data: { name: 'CredentialField', file: 'credential-field.tsx' } },
      ],
    },
    {
      name: 'two components, neither named after the file',
      filename: FILE,
      code: `export const A = () => <i />\nexport function B() { return <b /> }`,
      errors: [
        {
          messageId: 'misnamed',
          data: { file: 'credentials-form.tsx', name: 'A', expected: 'CredentialsForm' },
        },
        { messageId: 'another', data: { name: 'B', file: 'b.tsx' } },
      ],
    },
    {
      name: 'a component wrapped in forwardRef beside another',
      filename: FILE,
      code: `import { forwardRef } from 'react'\nexport const CredentialsForm = () => <form />\nexport const Field = forwardRef(() => <input />)`,
      errors: [{ messageId: 'another', data: { name: 'Field', file: 'field.tsx' } }],
    },
    {
      name: 'one component not named after the file',
      filename: FILE,
      code: `export const LoginForm = () => <form />`,
      errors: [
        {
          messageId: 'misnamed',
          data: { file: 'credentials-form.tsx', name: 'LoginForm', expected: 'CredentialsForm' },
        },
      ],
    },
  ],
})
