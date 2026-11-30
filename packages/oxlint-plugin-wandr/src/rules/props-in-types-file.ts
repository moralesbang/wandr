import { defineRule } from '@oxlint/plugins'
import { isComponentName, kindOf, toPosix } from '../code-organization.ts'

// code-organization ORG-004: a component's props are a named type from a .types.ts file, never an
// inline object type. (A type declared in the .tsx itself is ORG-001's, and `import type` is
// already required by TypeScript's verbatimModuleSyntax.)

type Node = { type: string; [key: string]: unknown }

const hasTypeLiteral = (node: unknown): boolean => {
  if (!node || typeof node !== 'object') return false
  if (Array.isArray(node)) return node.some(hasTypeLiteral)
  const n = node as Node
  if (n.type === 'TSTypeLiteral') return true
  return Object.entries(n).some(
    ([key, value]) => key !== 'parent' && typeof value === 'object' && hasTypeLiteral(value),
  )
}

export const propsInTypesFile = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        "A component's props are a named type from a .types.ts file (code-organization ORG-004).",
    },
    messages: {
      inlineProps:
        "{{name}}'s props are an inline object type (code-organization ORG-004). Declare them as {{name}}Props in {{file}} and import it with `import type`.",
    },
    schema: [],
  },
  create(context) {
    const file = toPosix(context.filename)
    if (kindOf(file) !== 'component') return {}
    const typesFile = file
      .split('/')
      .pop()!
      .replace(/\.tsx$/, '.types.ts')

    const check = (name: string, fn: Node | null | undefined) => {
      if (!fn || !isComponentName(name)) return
      if (
        fn.type !== 'ArrowFunctionExpression' &&
        fn.type !== 'FunctionExpression' &&
        fn.type !== 'FunctionDeclaration'
      )
        return
      const [props] = fn.params as Node[]
      if (props && hasTypeLiteral(props.typeAnnotation)) {
        context.report({
          node: props as never,
          messageId: 'inlineProps',
          data: { name, file: typesFile },
        })
      }
    }

    // Only the top level: a component is never declared inside another (ORG-001, ORG-002).
    return {
      Program(program) {
        const visit = (statement: Node) => {
          if (
            statement.type === 'ExportNamedDeclaration' ||
            statement.type === 'ExportDefaultDeclaration'
          ) {
            if (statement.declaration) visit(statement.declaration as Node)
            return
          }
          if (statement.type === 'FunctionDeclaration') {
            check(((statement.id as Node | null)?.name as string) ?? 'Default', statement)
          }
          if (statement.type === 'VariableDeclaration') {
            for (const declarator of statement.declarations as Node[]) {
              const id = declarator.id as Node
              if (id.type === 'Identifier') check(id.name as string, declarator.init as Node)
            }
          }
        }
        for (const statement of (program as unknown as { body: Node[] }).body) visit(statement)
      },
    }
  },
})
