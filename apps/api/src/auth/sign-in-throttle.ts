// Why: DEC-API-018
const MAX_FAILURES = 5
const WINDOW_MS = 15 * 60 * 1000

type Window = { failures: number; endsAt: number }

let now: () => number = Date.now
const windows = new Map<string, Window>()

// Why: DEC-API-018
const currentWindow = (email: string) => {
  const window = windows.get(email)
  if (window && window.endsAt <= now()) {
    windows.delete(email)
    return undefined
  }
  return window
}

export const signInThrottle = {
  // Why: DEC-API-018
  retryAfter(email: string) {
    const window = currentWindow(email)
    return window && window.failures >= MAX_FAILURES ? Math.ceil((window.endsAt - now()) / 1000) : 0
  },

  recordFailure(email: string) {
    const window = currentWindow(email)
    if (window) window.failures++
    else windows.set(email, { failures: 1, endsAt: now() + WINDOW_MS })
  },

  clear(email: string) {
    windows.delete(email)
  },

  // Why: DEC-API-018
  reset(clock: () => number = Date.now) {
    windows.clear()
    now = clock
  },
}
