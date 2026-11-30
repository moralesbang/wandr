import { defineRule } from '@oxlint/plugins'
import {
  componentNameOf,
  declarationsOf,
  isComponentName,
  kindOf,
  toPosix,
} from '../code-organization.ts'

// code-organization ORG-002: a .tsx file holds exactly one component, named after the file.

export const oneComponentPerFile = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'A .tsx file holds one component, named after the file (code-organization ORG-002).',
    },
    messages: {
      another:
        '{{name}} is a second component in this file (code-organization ORG-002). Move it to its own {{file}}.',
      misnamed:
        'The component in {{file}} is named {{name}} (code-organization ORG-002). Name it {{expected}}, or name the file after it.',
    },
    schema: [],
  },
  create(context) {
    const file = toPosix(context.filename)
    if (kindOf(file) !== 'component') return {}
    const expected = componentNameOf(file)
    return {
      Program(program) {
        const components = declarationsOf(program as never).filter(
          (declaration) => declaration.what === 'function' && isComponentName(declaration.name),
        )
        const own = components.find((c) => 'name' in c && c.name === expected) ?? components[0]
        for (const component of components) {
          const name = 'name' in component ? component.name : ''
          if (component === own) {
            if (name !== expected) {
              context.report({
                node: component.node as never,
                messageId: 'misnamed',
                data: { file: file.split('/').pop()!, name, expected },
              })
            }
            continue
          }
          const kebab = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
          context.report({
            node: component.node as never,
            messageId: 'another',
            data: { name, file: `${kebab}.tsx` },
          })
        }
      },
    }
  },
})
