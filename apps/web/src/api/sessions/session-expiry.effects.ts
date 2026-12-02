import type { QueryClient } from '@tanstack/react-query'
import { sessionQueries } from './queries'
import { announceSessionChange } from './session-channel.effects'

let rerunGuards: (() => void) | undefined

// Why: SPEC-walk-screen D11
export const onSessionExpired = (listener: () => void) => {
  rerunGuards = listener
}

// Why: SPEC-walk-screen D11, DEC-WEB-026
export const expireSession = (queryClient: QueryClient) => {
  queryClient.clear()
  queryClient.setQueryData(sessionQueries.current().queryKey, null)
  announceSessionChange()
  rerunGuards?.()
}
