import { definePlugin } from '@oxlint/plugins'
import { noCrossFeatureImports } from './rules/no-cross-feature-imports.ts'
import { oneComponentPerFile } from './rules/one-component-per-file.ts'
import { oneHookPerFile } from './rules/one-hook-per-file.ts'
import { oneKindPerFile } from './rules/one-kind-per-file.ts'
import { ownedFilesPrivate } from './rules/owned-files-private.ts'
import { propsInTypesFile } from './rules/props-in-types-file.ts'
import { pureUtils } from './rules/pure-utils.ts'

// Wandr's own lint rules: each one turns a convention in knowledge/ into an
// error (knowledge/standards/lint-rules.md). Referenced as `wandr/<rule-name>`.
export default definePlugin({
  meta: { name: 'wandr' },
  rules: {
    'no-cross-feature-imports': noCrossFeatureImports,
    'one-kind-per-file': oneKindPerFile,
    'one-component-per-file': oneComponentPerFile,
    'one-hook-per-file': oneHookPerFile,
    'props-in-types-file': propsInTypesFile,
    'pure-utils': pureUtils,
    'owned-files-private': ownedFilesPrivate,
  },
})
