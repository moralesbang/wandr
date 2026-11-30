// The failed sign-in limiter of the spec's D6. Keyed by the normalized email,
// not the user, so it can't reveal whether an account exists. It lives in the
// API process, which is enough for a single replica; a deploy resets it.

const MAX_FAILURES = 5
const WINDOW_MS = 15 * 60 * 1000

type Window = { failures: number; endsAt: number }

let now: () => number = Date.now
const windows = new Map<string, Window>()

// A fixed window that starts at the first failure; an ended one is forgotten.
const currentWindow = (email: string) => {
  const window = windows.get(email)
  if (window && window.endsAt <= now()) {
    windows.delete(email)
    return undefined
  }
  return window
}

export const signInThrottle = {
  /** Seconds until the email may try again; 0 when it may now. Doesn't extend the window. */
  retryAfter(email: string) {
    const window = currentWindow(email)
    return window && window.failures >= MAX_FAILURES ? Math.ceil((window.endsAt - now()) / 1000) : 0
  },

  recordFailure(email: string) {
    const window = currentWindow(email)
    if (window) window.failures++
    else windows.set(email, { failures: 1, endsAt: now() + WINDOW_MS })
  },

  /** A successful sign-in clears the email's count. */
  clear(email: string) {
    windows.delete(email)
  },

  /** Forgets every count. Tests pass a clock to move time without waiting. */
  reset(clock: () => number = Date.now) {
    windows.clear()
    now = clock
  },
}
