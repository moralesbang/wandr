import { useMemo } from 'react'

// Why: DEC-WEB-017
export const useFailedOffline = (error: unknown) =>
  useMemo(() => Boolean(error) && !navigator.onLine, [error])
