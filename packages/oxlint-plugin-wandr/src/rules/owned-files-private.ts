import { existsSync } from 'node:fs'
import path from 'node:path'
import { defineRule } from '@oxlint/plugins'
import { toPosix } from '../code-organization.ts'

// code-organization ORG-006: a <name>.types.ts, .utils.ts, .constants.ts or .effects.ts beside a <name>.tsx
// belongs to that component, and only its own <name>.* files import it. A second consumer's
// import fails until the code moves out (ORG-007).

const SRC = /^(?<src>.*\/src)\//
const ALIAS = '@/'
const OWNED = /^(?<name>[^.]+)\.(?<kind>types|utils|constants|effects)(\.ts)?$/

const resolve = (specifier: string, file: string): string | null => {
  if (specifier.startsWith('.')) return path.posix.resolve(path.posix.dirname(file), specifier)
  if (specifier.startsWith(ALIAS)) {
    const src = SRC.exec(file)?.groups?.src
    return src ? path.posix.join(src, specifier.slice(ALIAS.length)) : null
  }
  return null
}

export const ownedFilesPrivate = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        "A component's own types, utils, constants and effects files are imported only by that component's files (code-organization ORG-006).",
    },
    messages: {
      owned:
        '{{target}} belongs to {{owner}}.tsx, and only {{owner}}.* files import it (code-organization ORG-006). Move what you need to a file named after its concept, with no .tsx of the same name (ORG-007), and import it from there.',
    },
    schema: [],
  },
  create(context) {
    const file = toPosix(context.filename)
    const dir = path.posix.dirname(file)
    const own = path.posix.basename(file)

    const check = (node: { source?: unknown } & object) => {
      const source = node.source as { type?: string; value?: unknown } | null | undefined
      if (!source || source.type !== 'Literal' || typeof source.value !== 'string') return
      const target = resolve(source.value, file)
      if (!target) return
      const owned = OWNED.exec(path.posix.basename(target))?.groups
      if (!owned) return
      const targetDir = path.posix.dirname(target)
      if (!existsSync(path.join(targetDir, `${owned.name}.tsx`))) return
      if (targetDir === dir && own.startsWith(`${owned.name}.`)) return
      context.report({
        node: source as never,
        messageId: 'owned',
        data: { target: `${owned.name}.${owned.kind}.ts`, owner: owned.name },
      })
    }

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    }
  },
})
