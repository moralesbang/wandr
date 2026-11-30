import { useMemo, useSyncExternalStore } from 'react'

// Why: SPEC-auth-screens D6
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

export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine)

// Why: DEC-WEB-017
export const useFailedOffline = (error: unknown) =>
  useMemo(() => Boolean(error) && !navigator.onLine, [error])
