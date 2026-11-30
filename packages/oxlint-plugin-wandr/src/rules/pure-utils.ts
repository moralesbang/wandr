import { defineRule } from '@oxlint/plugins'
import { isHookName, kindOf, toPosix } from '../code-organization.ts'

// code-organization ORG-005: a .utils.ts file holds pure functions: no React, no I/O, no time or
// randomness.

type Node = { type: string; [key: string]: unknown }

// Globals whose use, as an object or a call, reaches outside the function's arguments.
const IMPURE_GLOBALS = new Set([
  'window',
  'document',
  'navigator',
  'localStorage',
  'sessionStorage',
  'location',
  'history',
  'crypto',
  'performance',
  'fetch',
  'addEventListener',
  'removeEventListener',
])

const identifierName = (node: unknown) =>
  node && (node as Node).type === 'Identifier' ? ((node as Node).name as string) : null

export const pureUtils = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'A .utils.ts file holds only pure functions (code-organization ORG-005).',
    },
    messages: {
      react:
        'A utils file imports {{source}} (code-organization ORG-005). Utils are pure: move what needs React to a hook or a component, or what is impure and not React to the <name>.effects.ts file.',
      hook: 'A utils file calls the hook {{name}} (code-organization ORG-005). Move the code that calls it to a hook, or to the <name>.effects.ts file if it is impure and not React.',
      impure:
        'A utils file reaches {{what}} (code-organization ORG-005). Utils are pure: take the value as an argument, or move this to a hook, a component or the <name>.effects.ts file.',
    },
    schema: [],
  },
  create(context) {
    if (kindOf(toPosix(context.filename)) !== 'utils') return {}

    const impure = (node: unknown, what: string) =>
      context.report({ node: node as never, messageId: 'impure', data: { what } })

    return {
      ImportDeclaration(node) {
        const source = (node as unknown as { source: { value: string } }).source.value
        if (
          source === 'react' ||
          source.startsWith('react/') ||
          source === 'react-dom' ||
          source.startsWith('react-dom/')
        ) {
          context.report({ node: node as never, messageId: 'react', data: { source } })
        }
      },
      MemberExpression(node) {
        const n = node as unknown as Node
        const object = identifierName(n.object)
        const property = n.computed ? null : identifierName(n.property)
        if (object && IMPURE_GLOBALS.has(object)) impure(node, object)
        else if (object === 'Date' && property === 'now') impure(node, 'Date.now()')
        else if (object === 'Math' && property === 'random') impure(node, 'Math.random()')
      },
      CallExpression(node) {
        const name = identifierName((node as unknown as Node).callee)
        if (!name) return
        if (isHookName(name)) {
          context.report({ node: node as never, messageId: 'hook', data: { name } })
        } else if (IMPURE_GLOBALS.has(name)) impure(node, `${name}()`)
      },
      NewExpression(node) {
        const n = node as unknown as Node
        if (identifierName(n.callee) === 'Date' && (n.arguments as unknown[]).length === 0) {
          impure(node, 'new Date() without an argument')
        }
      },
    }
  },
})
