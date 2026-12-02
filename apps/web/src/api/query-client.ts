import { isNotFound } from '@tanstack/react-router'
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'
import { sessionQueries } from './sessions/queries'
import { expireSession } from './sessions/session-expiry.effects'

// Why: DEC-WEB-056
const endsSession = (error: unknown) =>
  error instanceof ApiError &&
  error.status === 401 &&
  Boolean(queryClient.getQueryData(sessionQueries.current().queryKey))

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => endsSession(error) && expireSession(queryClient),
  }),
  mutationCache: new MutationCache({
    onError: (error) => endsSession(error) && expireSession(queryClient),
  }),
  defaultOptions: {
    queries: {
      // Why: DEC-WEB-030, DEC-WEB-002
      retry: (failureCount, error) =>
        navigator.onLine &&
        failureCount < 2 &&
        !isNotFound(error) &&
        !(error instanceof ApiError && error.status < 500),
      // Why: DEC-WEB-030
      networkMode: 'always',
    },
    mutations: { networkMode: 'always' },
  },
})

// Why: DL-002
export type DataContext = { queryClient: QueryClient }
