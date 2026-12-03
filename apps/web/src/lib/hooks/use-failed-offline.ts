import { useMemo } from 'react'

export const useFailedOffline = (error: unknown) =>
  useMemo(() => Boolean(error) && !navigator.onLine, [error])
