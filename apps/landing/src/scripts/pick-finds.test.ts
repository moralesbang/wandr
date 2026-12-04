import { describe, expect, it } from 'vitest'
import { labelReach, pickFinds } from './pick-finds'

const middle = () => 0.5
const labels = ['a puddle', 'a warm doorstep', 'a butterfly', 'another cat', 'a fig tree']

describe('pickFinds', () => {
  it('finds nothing on a stretch shorter than 40px', () => {
    expect(pickFinds(200, 239, labels, middle)).toEqual([])
  })

  it('finds nothing when no label fits before the end of the stretch', () => {
    expect(pickFinds(0, 60, ['a very long label that never fits'], middle)).toEqual([])
  })

  it('keeps every label inside the strip, so it never runs off the left edge', () => {
    for (const find of pickFinds(0, 400, labels, () => 0)) {
      expect(find.x).toBeGreaterThanOrEqual(labelReach(find.label))
    }
  })

  it('keeps each label clear of the previous find, whatever the random draw', () => {
    const long = ['un pájaro en un cable', 'una caja de cartón', 'una ventana abierta']
    const patterns = [
      [0.999, 0],
      [0, 0.999],
      [0.5, 0.5],
      [0.999, 0.999],
      [0, 0],
    ]
    const room = patterns.flatMap((draws) => {
      let call = 0
      const random = () => draws[call++ % draws.length] ?? 0
      const finds = pickFinds(0, 760, long, random)
      return finds.slice(1).map((find, index) => {
        const previous = finds[index]
        return find.x - labelReach(find.label) - (previous?.x ?? 0)
      })
    })
    expect(room.length).toBeGreaterThan(0)
    expect(Math.min(...room)).toBeGreaterThanOrEqual(0)
  })

  it('places one find per 240px, at most three', () => {
    expect(pickFinds(200, 500, labels, middle)).toHaveLength(1)
    expect(pickFinds(200, 700, labels, middle)).toHaveLength(2)
    expect(pickFinds(200, 5000, labels, middle)).toHaveLength(3)
  })

  it('spreads the finds left to right inside the stretch', () => {
    for (let run = 0; run < 20; run++) {
      const xs = pickFinds(200, 1300, labels, Math.random).map((find) => find.x)
      expect(xs).toEqual(xs.toSorted((a, b) => a - b))
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(200)
      expect(Math.max(...xs)).toBeLessThanOrEqual(1300)
    }
  })

  it('never repeats a label in one walk and only uses the labels it was given', () => {
    const picked = pickFinds(200, 5000, labels, Math.random).map((find) => find.label)
    expect(new Set(picked).size).toBe(picked.length)
    for (const label of picked) expect(labels).toContain(label)
  })
})
