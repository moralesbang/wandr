export type MotionState = { paused: boolean; manual: boolean }

export type MotionQuery = Pick<
  MediaQueryList,
  'matches' | 'addEventListener' | 'removeEventListener'
>

export type MotionListener = (paused: boolean) => void

export const initialMotionState = (reducedMotion: boolean): MotionState => ({
  paused: reducedMotion,
  manual: false,
})

export const motionAfterPreferenceChange = (
  state: MotionState,
  reducedMotion: boolean,
): MotionState => (state.manual ? state : { paused: reducedMotion, manual: false })

export const motionAfterToggle = (state: MotionState): MotionState => ({
  paused: !state.paused,
  manual: true,
})

export type MotionController = {
  isPaused: () => boolean
  toggle: () => void
  subscribe: (listener: MotionListener) => () => void
  destroy: () => void
}

export const createMotionController = (query: MotionQuery): MotionController => {
  let state = initialMotionState(query.matches)
  const listeners = new Set<MotionListener>()

  const update = (next: MotionState) => {
    const changed = next.paused !== state.paused
    state = next
    if (changed) for (const listener of listeners) listener(state.paused)
  }

  const onPreference = (event: { matches: boolean }) =>
    update(motionAfterPreferenceChange(state, event.matches))

  query.addEventListener('change', onPreference)

  return {
    isPaused: () => state.paused,
    toggle: () => update(motionAfterToggle(state)),
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    destroy: () => {
      query.removeEventListener('change', onPreference)
      listeners.clear()
    },
  }
}

let shared: MotionController | undefined

const reflect = (paused: boolean) => {
  document.documentElement.dataset.motion = paused ? 'paused' : 'playing'
}

const motion = (): MotionController => {
  if (!shared) {
    shared = createMotionController(window.matchMedia('(prefers-reduced-motion: reduce)'))
    reflect(shared.isPaused())
    shared.subscribe(reflect)
  }
  return shared
}

export const isMotionPaused = (): boolean => motion().isPaused()

export const toggleMotion = (): void => motion().toggle()

export const onMotionChange = (listener: MotionListener): (() => void) =>
  motion().subscribe(listener)
