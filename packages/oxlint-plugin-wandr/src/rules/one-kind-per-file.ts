import path from 'node:path'
import { defineRule } from '@oxlint/plugins'
import {
  type Declaration,
  type Kind,
  declarationsOf,
  isComponentName,
  isHookName,
  kindOf,
  toPosix,
} from '../code-organization.ts'

// code-organization ORG-001: a file is named for one kind of code and holds only that kind.

const HOLDS: Record<Kind, string> = {
  component: 'its component',
  hook: 'its hook and the functions it keeps private',
  types: 'type and interface declarations',
  utils: 'pure functions',
  constants: 'const values that are not functions',
  effects: 'impure functions, module state and side effects',
}

// `credentials-form.tsx` -> `credentials-form`; `x.utils.ts` -> `x`.
const baseOf = (file: string) =>
  path.posix.basename(file).replace(/(\.(types|utils|constants|effects))?\.tsx?$/, '')
const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

// Where a declaration that doesn't fit its file belongs.
const destinationOf = (declaration: Declaration, base: string): { found: string; fix: string } => {
  if (declaration.what === 'type') return { found: 'a type', fix: `${base}.types.ts` }
  if (declaration.what === 'value') {
    return declaration.mutable
      ? { found: 'module state', fix: `${base}.effects.ts` }
      : { found: 'a value', fix: `${base}.constants.ts` }
  }
  if (declaration.what === 'function') {
    if (isHookName(declaration.name))
      return { found: 'a hook', fix: `${kebab(declaration.name)}.ts` }
    if (isComponentName(declaration.name))
      return { found: 'a component', fix: `${kebab(declaration.name)}.tsx` }
    return { found: 'a function', fix: `${base}.utils.ts` }
  }
  return { found: 'a statement', fix: `${base}.effects.ts` }
}

const fits = (kind: Kind, declaration: Declaration): boolean => {
  switch (kind) {
    case 'component':
      return declaration.what === 'function' && isComponentName(declaration.name)
    case 'hook':
      return (
        declaration.what === 'function' &&
        (isHookName(declaration.name) ||
          (!declaration.exported && !isComponentName(declaration.name)))
      )
    case 'types':
      return declaration.what === 'type'
    case 'utils':
      return declaration.what === 'function' && !isHookName(declaration.name)
    case 'constants':
      return declaration.what === 'value' && !declaration.mutable
    case 'effects':
      return (
        declaration.what === 'value' ||
        declaration.what === 'other' ||
        (declaration.what === 'function' &&
          !isHookName(declaration.name) &&
          !isComponentName(declaration.name))
      )
  }
}

export const oneKindPerFile = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'A file is named for one kind of code and holds only that kind (code-organization ORG-001).',
    },
    messages: {
      noKind:
        "This file's name gives no kind of code (code-organization ORG-001). Rename it <name>.tsx, use-<name>.ts, <name>.types.ts, <name>.utils.ts, <name>.constants.ts or <name>.effects.ts, and split it if it holds more than one kind.",
      misplaced:
        '{{name}} is {{found}}, and a {{kind}} file holds only {{holds}} (code-organization ORG-001). Move it to {{fix}}.',
    },
    schema: [],
  },
  create(context) {
    const file = toPosix(context.filename)
    const kind = kindOf(file)
    return {
      Program(program) {
        if (!kind) {
          context.report({ node: program as never, messageId: 'noKind' })
          return
        }
        const base = baseOf(file)
        for (const declaration of declarationsOf(program as never)) {
          if (fits(kind, declaration)) continue
          const { found, fix } = destinationOf(declaration, base)
          context.report({
            node: declaration.node as never,
            messageId: 'misplaced',
            data: {
              name: 'name' in declaration ? declaration.name : 'This statement',
              found,
              kind,
              holds: HOLDS[kind],
              fix,
            },
          })
        }
      },
    }
  },
})
