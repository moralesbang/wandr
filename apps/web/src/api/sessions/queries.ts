import { queryOptions } from '@tanstack/react-query'
import { api, ApiError, unwrap } from '../client'

export const sessionQueries = {
  all: () => ['sessions'] as const,
  current: () =>
    queryOptions({
      queryKey: [...sessionQueries.all(), 'current'] as const,
      queryFn: async () => {
        try {
          return await unwrap(api.GET('/api/auth/session'))
        } catch (error) {
          if (error instanceof ApiError && error.status === 401) return null
          throw error
        }
      },
      staleTime: Infinity,
    }),
}
