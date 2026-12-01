import { isNotFound } from '@tanstack/react-router'
import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Why: SPEC-auth-screens D2, DEC-WEB-002
      retry: (failureCount, error) =>
        navigator.onLine &&
        failureCount < 2 &&
        !isNotFound(error) &&
        !(error instanceof ApiError && error.status < 500),
      // Why: SPEC-auth-screens D2
      networkMode: 'always',
    },
    mutations: { networkMode: 'always' },
  },
})

// Why: DL-002
export type DataContext = { queryClient: QueryClient }
