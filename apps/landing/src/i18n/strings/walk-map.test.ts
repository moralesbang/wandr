import { describe, expect, it } from 'vitest'
import { findsLabel } from './walk-map'

describe('findsLabel', () => {
  it('uses the singular only for exactly one find', () => {
    expect(findsLabel('en', 1)).toBe('1 find')
    expect(findsLabel('es', 1)).toBe('1 hallazgo')
  })

  it('uses the plural for zero and for many finds', () => {
    expect(findsLabel('en', 0)).toBe('0 finds')
    expect(findsLabel('en', 3)).toBe('3 finds')
    expect(findsLabel('es', 3)).toBe('3 hallazgos')
  })
})
