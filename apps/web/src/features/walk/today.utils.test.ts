import { describe, expect, test } from 'vitest'
import { todayOf } from './today.utils'

describe('todayOf gives the local day of a date as YYYY-MM-DD', () => {
  test.each([
    ['a single-digit month and day, padded', new Date(2026, 0, 5, 9, 30), '2026-01-05'],
    ['a double-digit month and day', new Date(2026, 10, 21, 12, 0), '2026-11-21'],
    ['the last minute of the year', new Date(2026, 11, 31, 23, 59), '2026-12-31'],
    ['the first minute of the year', new Date(2027, 0, 1, 0, 0), '2027-01-01'],
    ['a leap day', new Date(2028, 1, 29, 18, 0), '2028-02-29'],
  ])('%s', (_case, date, expected) => {
    expect(todayOf(date)).toBe(expected)
  })
})
