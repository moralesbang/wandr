import type { QueryClient } from '@tanstack/react-query'
import { sessionQueries } from './queries'
import { announceSessionChange } from './session-channel.effects'

let rerunGuards: (() => void) | undefined

export const onSessionExpired = (listener: () => void) => {
  rerunGuards = listener
}

export const expireSession = (queryClient: QueryClient) => {
  queryClient.clear()
  queryClient.setQueryData(sessionQueries.current().queryKey, null)
  announceSessionChange()
  rerunGuards?.()
}
