import { defineRule } from '@oxlint/plugins'
import { declarationsOf, hookNameOf, isHookName, kindOf, toPosix } from '../code-organization.ts'

// code-organization ORG-003: a hook file holds exactly one hook, named after the file.

export const oneHookPerFile = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'A use-<name>.ts file holds one hook, named after the file (code-organization ORG-003).',
    },
    messages: {
      another:
        '{{name}} is a second hook in this file (code-organization ORG-003). Move it to its own {{file}}.',
      misnamed:
        'The hook in {{file}} is named {{name}} (code-organization ORG-003). Name it {{expected}}, or name the file after it.',
      none: '{{file}} declares no hook (code-organization ORG-003). Declare {{expected}} in it, or rename the file for the kind it holds.',
    },
    schema: [],
  },
  create(context) {
    const file = toPosix(context.filename)
    if (kindOf(file) !== 'hook') return {}
    const base = file.split('/').pop()!
    const expected = hookNameOf(file)
    return {
      Program(program) {
        const hooks = declarationsOf(program as never).filter(
          (declaration) => declaration.what === 'function' && isHookName(declaration.name),
        )
        if (hooks.length === 0) {
          context.report({
            node: program as never,
            messageId: 'none',
            data: { file: base, expected },
          })
          return
        }
        const own = hooks.find((h) => 'name' in h && h.name === expected) ?? hooks[0]
        for (const hook of hooks) {
          const name = 'name' in hook ? hook.name : ''
          if (hook === own) {
            if (name !== expected) {
              context.report({
                node: hook.node as never,
                messageId: 'misnamed',
                data: { file: base, name, expected },
              })
            }
            continue
          }
          const kebab = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
          context.report({
            node: hook.node as never,
            messageId: 'another',
            data: { name, file: `${kebab}.ts` },
          })
        }
      },
    }
  },
})
