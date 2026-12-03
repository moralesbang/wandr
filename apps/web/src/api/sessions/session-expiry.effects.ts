import type { QueryClient } from '@tanstack/react-query'
import { sessionQueries } from './queries'
import { announceSessionChange } from './session-channel.effects'

let rerunGuards: (() => void) | undefined

// Why: DEC-WEB-056
export const onSessionExpired = (listener: () => void) => {
  rerunGuards = listener
}

// Why: DEC-WEB-056, DEC-WEB-026
export const expireSession = (queryClient: QueryClient) => {
  queryClient.clear()
  queryClient.setQueryData(sessionQueries.current().queryKey, null)
  announceSessionChange()
  rerunGuards?.()
}
