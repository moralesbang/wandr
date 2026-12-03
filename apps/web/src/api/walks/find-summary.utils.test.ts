import { describe, expect, test } from 'vitest'
import { findContentsOf, findTitleOf } from './find-summary.utils'

describe('findTitleOf names a find by the first line of its note', () => {
  test.each([
    ['one line', 'Iron gate', 'Iron gate'],
    ['the first of several lines', 'Iron gate\nA second line', 'Iron gate'],
    ['leading blank lines', '\n\n  \nCanal bridge', 'Canal bridge'],
    ['Windows line endings', 'Iron gate\r\nA second line', 'Iron gate'],
    ['surrounding spaces', '   Iron gate   ', 'Iron gate'],
    ['only whitespace', ' \n \r\n ', 'Photo'],
    ['an empty note', '', 'Photo'],
    ['no note', null, 'Photo'],
  ])('%s', (_case, note, title) => {
    expect(findTitleOf(note)).toBe(title)
  })
})

describe('findContentsOf says what a find holds', () => {
  test.each([
    ['a note', 'Iron gate', null, 'Note'],
    ['a photo', null, 'photo-id', 'Photo'],
    ['a note and a photo', 'Iron gate', 'photo-id', 'Note and photo'],
    ['a blank note and a photo', '  \n ', 'photo-id', 'Photo'],
    ['a blank note and no photo', '  ', null, 'Photo'],
  ])('%s', (_case, note, photoId, contents) => {
    expect(findContentsOf(note, photoId)).toBe(contents)
  })
})
