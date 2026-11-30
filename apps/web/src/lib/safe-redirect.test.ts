import { describe, expect, test } from 'vitest'
import { safeRedirect } from './safe-redirect'

describe('safeRedirect', () => {
  test.each(['/', '/walks/abc', '/walks/abc?step=2#x'])('accepts %j', (value) => {
    expect(safeRedirect(value)).toBe(value)
  })

  test.each([
    undefined,
    '',
    'walks',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    'https://evil.example',
    'javascript:alert(1)',
    '/sign-in',
    '/sign-up?x=1',
    '/.//evil.example',
    '/..//evil.example',
    '//[',
  ])('rejects %j', (value) => {
    expect(safeRedirect(value)).toBeUndefined()
  })
})
