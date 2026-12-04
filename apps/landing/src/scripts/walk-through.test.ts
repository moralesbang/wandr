import { describe, expect, it } from 'vitest'
import {
  completeScene,
  cumulativeFractions,
  isWalkPaused,
  loopDuration,
  nextModeOnToggle,
  stepDurations,
  walkSceneAt,
} from './walk-through'

const [notice, keep, revisit] = stepDurations

describe('walkSceneAt', () => {
  it('starts on a quiet map with no finds on step 1', () => {
    expect(walkSceneAt(0)).toEqual({ step: 1, route: 0, points: 0, finds: 0 })
  })

  it('moves to step 2 exactly when the notice step is over', () => {
    expect(walkSceneAt(notice - 1).step).toBe(1)
    expect(walkSceneAt(notice).step).toBe(2)
  })

  it('drops the first find part of the way through step 2, with the route still hidden', () => {
    expect(walkSceneAt(notice + keep * 0.1)).toMatchObject({ step: 2, finds: 0, route: 0 })
    expect(walkSceneAt(notice + keep * 0.9)).toMatchObject({ step: 2, finds: 1, route: 0 })
  })

  it('starts step 3 with the first find kept and the route not drawn', () => {
    expect(walkSceneAt(notice + keep)).toMatchObject({ step: 3, finds: 1, route: 0, points: 0 })
  })

  it('draws the route monotonically through step 3 and never loses finds', () => {
    let previous = walkSceneAt(notice + keep)
    for (let elapsed = notice + keep; elapsed < loopDuration; elapsed += 50) {
      const scene = walkSceneAt(elapsed)
      expect(scene.route).toBeGreaterThanOrEqual(previous.route)
      expect(scene.points).toBeGreaterThanOrEqual(previous.points)
      expect(scene.finds).toBeGreaterThanOrEqual(previous.finds)
      previous = scene
    }
  })

  it('lands all three finds and all eight points before the rest begins', () => {
    expect(walkSceneAt(notice + keep + revisit)).toMatchObject({
      step: 3,
      route: 1,
      points: 8,
      finds: 3,
    })
  })

  it('holds the finished walk still during the rest', () => {
    expect(walkSceneAt(notice + keep + revisit + 900)).toEqual(completeScene)
  })

  it('loops back to step 1 after the rest and tolerates negative time', () => {
    expect(walkSceneAt(loopDuration)).toEqual(walkSceneAt(0))
    expect(walkSceneAt(loopDuration + notice).step).toBe(2)
    expect(walkSceneAt(-1).step).toBe(3)
  })
})

describe('completeScene', () => {
  it('is step 3 fully drawn with three finds, the still state for paused motion', () => {
    expect(completeScene).toEqual({ step: 3, route: 1, points: 8, finds: 3 })
  })
})

describe('cumulativeFractions', () => {
  it('returns one fraction per vertex, from 0 to 1, by travelled length', () => {
    expect(
      cumulativeFractions([
        [0, 0],
        [10, 0],
        [10, 30],
      ]),
    ).toEqual([0, 0.25, 1])
  })
})

describe('pause modes', () => {
  it('follows the global motion setting unless the visitor chose otherwise', () => {
    expect(isWalkPaused('auto', true)).toBe(true)
    expect(isWalkPaused('auto', false)).toBe(false)
    expect(isWalkPaused('play', true)).toBe(false)
    expect(isWalkPaused('pause', false)).toBe(true)
  })

  it('lets the visitor play under reduced motion and pause while playing', () => {
    expect(nextModeOnToggle('auto', true)).toBe('play')
    expect(nextModeOnToggle('auto', false)).toBe('pause')
    expect(nextModeOnToggle('pause', false)).toBe('play')
  })
})
