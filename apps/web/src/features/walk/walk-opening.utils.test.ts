import type { WalkSummary } from '@wandr/contract'
import { describe, expect, test } from 'vitest'
import { openingOf } from './walk-opening.utils'

const park = { south: 6.2, west: -75.6, north: 6.3, east: -75.5 }
const coast = { south: 10.3, west: -75.6, north: 10.5, east: -75.4 }

const summary = (id: string, bounds: WalkSummary['bounds']): WalkSummary => ({
  id,
  title: id,
  date: '2026-11-21',
  findCount: bounds ? 1 : 0,
  hasLink: false,
  bounds,
})

describe('openingOf picks where a new walk opens', () => {
  test.each([
    [
      'the walk itself, once it has finds or a route',
      [summary('new', coast), summary('old', park)],
      { kind: 'fit', bounds: coast },
    ],
    [
      'the latest walk, when the new one is empty',
      [summary('new', null), summary('old', park)],
      { kind: 'fit', bounds: park },
    ],
    [
      'the latest walk that has finds or a route',
      [summary('new', null), summary('empty', null), summary('old', park)],
      { kind: 'fit', bounds: park },
    ],
    [
      'asks when no walk has finds or a route',
      [summary('new', null), summary('empty', null)],
      { kind: 'ask' },
    ],
    ['asks on the first walk', [summary('new', null)], { kind: 'ask' }],
    ['asks when the list has not caught up with the new walk', [], { kind: 'ask' }],
  ] as const)('%s', (_case, walks, expected) => {
    expect(openingOf('new', walks)).toEqual(expected)
  })
})
