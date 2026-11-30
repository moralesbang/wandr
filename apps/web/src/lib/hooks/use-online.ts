import { useMemo, useSyncExternalStore } from 'react'

// The copy for a visitor without a connection, approved by the owner for #34.
export const OFFLINE = "You're offline."
export const OFFLINE_RETRY = "You're offline. Connect and try again."

const subscribe = (onChange: () => void) => {
  addEventListener('online', onChange)
  addEventListener('offline', onChange)
  return () => {
    removeEventListener('online', onChange)
    removeEventListener('offline', onChange)
  }
}

// Whether the browser has a connection, kept current as it comes and goes.
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine)

// Whether a failure came while the browser was offline. Judged when the failure arrives, so the
// message doesn't change under the visitor when the connection comes back.
export const useFailedOffline = (error: unknown) =>
  useMemo(() => Boolean(error) && !navigator.onLine, [error])
