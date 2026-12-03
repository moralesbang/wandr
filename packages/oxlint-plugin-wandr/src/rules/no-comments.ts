import { defineRule } from '@oxlint/plugins'
import { toPosix } from '../code-organization.ts'

type Comment = { type: 'Line' | 'Block' | 'Shebang'; value: string; start: number; end: number }
type Options = { baseline?: Record<string, number> }

const DIRECTIVE =
  /^(?:oxlint-(?:disable|enable)|eslint-(?:disable|enable)|@ts-expect-error\b|@vitest-environment\b|@jsx(?:ImportSource)?\b|[#@]__PURE__|[#@]__NO_SIDE_EFFECTS__|(?:c8|istanbul|v8) ignore\b)/
const TRIPLE_SLASH = /^\/\s*<(?:reference|amd-module)\b/
const LICENSE = /@license\b|@preserve\b|SPDX-License-Identifier:/

export const isAllowedComment = (comment: Comment) => {
  if (comment.type === 'Shebang') return true
  if (comment.type === 'Block' && comment.value.startsWith('!')) return true
  const text = comment.value.replace(/^\*+/, '').trim()
  return DIRECTIVE.test(text) || TRIPLE_SLASH.test(comment.value) || LICENSE.test(comment.value)
}

const baselineFor = (file: string, baseline: Record<string, number>) => {
  for (const [key, count] of Object.entries(baseline)) {
    if (file === key || file.endsWith(`/${key}`)) return count
  }
  return 0
}

export const noComments = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Code holds no comments, except tool directives and licenses (comments CMT-001).',
    },
    messages: {
      comment:
        'A comment (comments CMT-001). Say it in the code: a name, a type, an extracted function or a test. A reason that passes the ADR bar goes to docs/adr/.',
      stale:
        'This file has {{count}} comments and its no-comments baseline allows {{baseline}} (comments CMT-001). Lower its baseline in .oxlintrc.json to {{count}}.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          baseline: { type: 'object', additionalProperties: { type: 'integer', minimum: 0 } },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const options = (context.options[0] ?? {}) as Options
    const allowed = baselineFor(toPosix(context.filename), options.baseline ?? {})
    return {
      Program(program) {
        const comments = (context.sourceCode.getAllComments() as Comment[]).filter(
          (comment) => !isAllowedComment(comment),
        )
        if (comments.length < allowed) {
          context.report({
            node: program as never,
            messageId: 'stale',
            data: { count: String(comments.length), baseline: String(allowed) },
          })
          return
        }
        for (const comment of comments.slice(allowed)) {
          context.report({ node: comment as never, messageId: 'comment' })
        }
      },
    }
  },
})
