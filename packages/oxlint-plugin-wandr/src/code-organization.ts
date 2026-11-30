import path from 'node:path'

// Shared by the code-organization rules (knowledge/standards/code-organization.md):
// what kind of code a file is named for, and what its top level declares.

export type Kind = 'component' | 'hook' | 'types' | 'utils' | 'constants' | 'effects'

export const SUFFIX_KINDS = ['types', 'utils', 'constants', 'effects'] as const

const SUFFIXED = /^(?<name>[^.]+)\.(?<kind>types|utils|constants|effects)\.ts$/

export const toPosix = (file: string) => file.split(path.sep).join('/')

// The kind a file's name gives it, or null when its name gives none.
export const kindOf = (file: string): Kind | null => {
  const base = path.posix.basename(toPosix(file))
  const suffixed = SUFFIXED.exec(base)
  if (suffixed?.groups) return suffixed.groups.kind as Kind
  if (/^use-[^.]+\.ts$/.test(base)) return 'hook'
  if (/^[^.]+\.tsx$/.test(base)) return 'component'
  return null
}

// `credential-field.tsx` -> `CredentialField`; `use-online.ts` -> `useOnline`.
const camel = (kebab: string) => kebab.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase())
export const componentNameOf = (file: string) => {
  const name = camel(path.posix.basename(toPosix(file), '.tsx'))
  return name.charAt(0).toUpperCase() + name.slice(1)
}
export const hookNameOf = (file: string) => camel(path.posix.basename(toPosix(file), '.ts'))

export const isComponentName = (name: string) => /^[A-Z]/.test(name)
export const isHookName = (name: string) => /^use[A-Z0-9]/.test(name)

type Node = { type: string; [key: string]: unknown }

// A component may be wrapped: memo(...), forwardRef(...), lazy(...).
const WRAPPERS = new Set(['memo', 'forwardRef', 'lazy'])
const isWrapperCall = (node: Node) => {
  if (node.type !== 'CallExpression') return false
  const callee = node.callee as Node
  if (callee.type === 'Identifier') return WRAPPERS.has(callee.name as string)
  if (callee.type === 'MemberExpression') {
    const property = callee.property as Node
    return property.type === 'Identifier' && WRAPPERS.has(property.name as string)
  }
  return false
}

const unwrapExpression = (node: Node): Node =>
  node.type === 'TSAsExpression' ||
  node.type === 'TSSatisfiesExpression' ||
  node.type === 'ParenthesizedExpression'
    ? unwrapExpression(node.expression as Node)
    : node

const isFunctionValue = (init: Node | null | undefined) => {
  if (!init) return false
  const value = unwrapExpression(init)
  return (
    value.type === 'ArrowFunctionExpression' ||
    value.type === 'FunctionExpression' ||
    isWrapperCall(value)
  )
}

export type Declaration =
  | { what: 'type'; name: string; node: Node }
  | { what: 'function'; name: string; node: Node; exported: boolean }
  | { what: 'value'; name: string; node: Node; mutable: boolean }
  | { what: 'other'; node: Node }

// Every top-level statement but imports and `export { … }` of local names, as what it declares.
export const declarationsOf = (program: { body: unknown[] }): Declaration[] => {
  const out: Declaration[] = []
  const add = (statement: Node, exported: boolean) => {
    switch (statement.type) {
      case 'ImportDeclaration':
        return
      case 'ExportNamedDeclaration':
        if (statement.declaration) add(statement.declaration as Node, true)
        else if (statement.source) out.push({ what: 'other', node: statement })
        return
      case 'ExportDefaultDeclaration': {
        const declaration = statement.declaration as Node
        if (declaration.type === 'FunctionDeclaration' || isFunctionValue(declaration)) {
          const id = declaration.id as Node | null | undefined
          out.push({
            what: 'function',
            name: (id?.name as string | undefined) ?? 'default',
            node: statement,
            exported: true,
          })
        } else out.push({ what: 'other', node: statement })
        return
      }
      case 'TSTypeAliasDeclaration':
      case 'TSInterfaceDeclaration':
        out.push({ what: 'type', name: (statement.id as Node).name as string, node: statement })
        return
      case 'FunctionDeclaration':
        out.push({
          what: 'function',
          name: (statement.id as Node).name as string,
          node: statement,
          exported,
        })
        return
      case 'VariableDeclaration':
        for (const declarator of statement.declarations as Node[]) {
          const id = declarator.id as Node
          const name = id.type === 'Identifier' ? (id.name as string) : '(destructured)'
          if (isFunctionValue(declarator.init as Node | null)) {
            out.push({ what: 'function', name, node: declarator, exported })
          } else {
            out.push({ what: 'value', name, node: declarator, mutable: statement.kind !== 'const' })
          }
        }
        return
      default:
        out.push({ what: 'other', node: statement })
    }
  }
  for (const statement of program.body as Node[]) add(statement, false)
  return out
}
