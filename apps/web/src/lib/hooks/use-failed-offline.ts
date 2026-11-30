import { useMemo } from 'react'

// Whether a failure came while the browser was offline. Judged when the failure arrives, so the
// message doesn't change under the visitor when the connection comes back.
export const useFailedOffline = (error: unknown) =>
  useMemo(() => Boolean(error) && !navigator.onLine, [error])
