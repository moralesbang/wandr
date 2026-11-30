import { useSyncExternalStore } from 'react'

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
