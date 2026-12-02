import { describe, expect, test } from 'vitest'
import { changesOf } from './walk-details.utils'

const saved = { title: 'Morning at the park', date: '2026-11-21' }

describe('changesOf lists what a save sends', () => {
  test.each([
    ['nothing changed', saved, ['title', 'date'], {}],
    ['a new title', { ...saved, title: 'Evening' }, ['title'], { title: 'Evening' }],
    ['a new date', { ...saved, date: '2026-11-22' }, ['date'], { date: '2026-11-22' }],
    [
      'both, asked for both',
      { title: 'Evening', date: '2026-11-22' },
      ['title', 'date'],
      { title: 'Evening', date: '2026-11-22' },
    ],
    [
      'both changed, asked for the title alone',
      { title: 'Evening', date: '2026-11-22' },
      ['title'],
      { title: 'Evening' },
    ],
    [
      'a title with spaces around it',
      { ...saved, title: '  Evening  ' },
      ['title'],
      { title: 'Evening' },
    ],
    ['spaces around the saved title', { ...saved, title: '  Morning at the park ' }, ['title'], {}],
    ['an empty title', { ...saved, title: '   ' }, ['title'], {}],
    ['a title over 120 characters', { ...saved, title: 'a'.repeat(121) }, ['title'], {}],
    ['an empty date', { ...saved, date: '' }, ['date'], {}],
    [
      'an empty title beside a new date',
      { title: '', date: '2026-11-22' },
      ['title', 'date'],
      { date: '2026-11-22' },
    ],
  ] as const)('%s', (_case, values, names, changes) => {
    expect(changesOf(values, saved, names)).toEqual(changes)
  })
})
