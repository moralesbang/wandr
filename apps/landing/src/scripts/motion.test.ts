import { describe, expect, it, vi } from 'vitest'
import {
  createMotionController,
  initialMotionState,
  motionAfterPreferenceChange,
  motionAfterToggle,
  type MotionQuery,
} from './motion'

const fakeQuery = (matches: boolean) => {
  const handlers = new Set<(event: { matches: boolean }) => void>()
  const query = {
    matches,
    addEventListener: (_type: string, handler: (event: { matches: boolean }) => void) =>
      handlers.add(handler),
    removeEventListener: (_type: string, handler: (event: { matches: boolean }) => void) =>
      handlers.delete(handler),
  } as unknown as MotionQuery
  const emit = (next: boolean) => {
    for (const handler of handlers) handler({ matches: next })
  }
  return { query, emit, handlers }
}

describe('motion state', () => {
  it('starts paused exactly when the visitor prefers reduced motion', () => {
    expect(initialMotionState(true).paused).toBe(true)
    expect(initialMotionState(false).paused).toBe(false)
  })

  it('follows the system preference until the visitor chooses', () => {
    const followed = motionAfterPreferenceChange(initialMotionState(false), true)
    expect(followed).toEqual({ paused: true, manual: false })
    const chosen = motionAfterToggle(initialMotionState(false))
    expect(motionAfterPreferenceChange(chosen, false)).toBe(chosen)
  })
})

describe('motion controller', () => {
  it('toggles and tells subscribers only when the state really changes', () => {
    const { query, emit } = fakeQuery(false)
    const controller = createMotionController(query)
    const listener = vi.fn<(paused: boolean) => void>()
    controller.subscribe(listener)
    controller.toggle()
    expect(controller.isPaused()).toBe(true)
    expect(listener).toHaveBeenLastCalledWith(true)
    emit(true)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('stops following the system preference after a manual toggle', () => {
    const { query, emit } = fakeQuery(false)
    const controller = createMotionController(query)
    controller.toggle()
    controller.toggle()
    emit(true)
    expect(controller.isPaused()).toBe(false)
  })

  it('follows the system preference before any manual toggle', () => {
    const { query, emit } = fakeQuery(false)
    const controller = createMotionController(query)
    const listener = vi.fn<(paused: boolean) => void>()
    controller.subscribe(listener)
    emit(true)
    expect(controller.isPaused()).toBe(true)
    expect(listener).toHaveBeenCalledWith(true)
  })

  it('returns an unsubscribe that stops notifications and a destroy that detaches the query', () => {
    const { query, handlers } = fakeQuery(false)
    const controller = createMotionController(query)
    const listener = vi.fn<(paused: boolean) => void>()
    const unsubscribe = controller.subscribe(listener)
    unsubscribe()
    controller.toggle()
    expect(listener).not.toHaveBeenCalled()
    controller.destroy()
    expect(handlers.size).toBe(0)
  })
})
