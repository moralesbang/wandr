import { describe, expect, test } from 'vitest'
import { safeRedirect } from './safe-redirect.utils'

describe('safeRedirect', () => {
  test.each(['/', '/walks/abc', '/walks/abc?step=2#x'])('accepts %j', (value) => {
    expect(safeRedirect(value, location.origin)).toBe(value)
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
    '/Sign-In',
    '/SIGN-UP',
    '/%73ign-in',
    '/%E0%A4%A',
  ])('rejects %j', (value) => {
    expect(safeRedirect(value, location.origin)).toBeUndefined()
  })

  // The router reads `$` in a path as a parameter: `/walks/$abc` would land on `/walks/undefined`.
  test.each([
    ['/walks/$abc', '/walks/%24abc'],
    ['/walks/$abc?q=$x#$y', '/walks/%24abc?q=$x#$y'],
  ])('escapes the $ in the path of %j', (value, expected) => {
    expect(safeRedirect(value, location.origin)).toBe(expected)
  })
})
