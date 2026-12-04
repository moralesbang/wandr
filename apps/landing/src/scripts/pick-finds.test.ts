import { describe, expect, it } from 'vitest'
import { FIND_LABELS, pickFinds } from './pick-finds'

const middle = () => 0.5

describe('pickFinds', () => {
  it('finds nothing on a stretch shorter than 40px', () => {
    expect(pickFinds(200, 239, middle)).toEqual([])
  })

  it('leaves room on the left for the first label', () => {
    const [first] = pickFinds(0, 400, middle)
    expect(first?.x).toBeGreaterThanOrEqual(150)
  })

  it('places one find per 360px, at most three', () => {
    expect(pickFinds(200, 500, middle)).toHaveLength(1)
    expect(pickFinds(200, 920, middle)).toHaveLength(2)
    expect(pickFinds(200, 5000, middle)).toHaveLength(3)
  })

  it('spreads the finds left to right inside the stretch', () => {
    const finds = pickFinds(200, 1300, Math.random)
    const xs = finds.map((find) => find.x)
    expect(xs).toEqual(xs.toSorted((a, b) => a - b))
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(200)
    expect(Math.max(...xs)).toBeLessThanOrEqual(1300)
  })

  it('never repeats a label in one walk', () => {
    const labels = pickFinds(200, 5000, Math.random).map((find) => find.label)
    expect(new Set(labels).size).toBe(labels.length)
    for (const label of labels) expect(FIND_LABELS).toContain(label)
  })
})
