import { definePlugin } from '@oxlint/plugins'
import { noCrossFeatureImports } from './rules/no-cross-feature-imports.ts'

export default definePlugin({
  meta: { name: 'wandr' },
  rules: {
    'no-cross-feature-imports': noCrossFeatureImports,
  },
})
