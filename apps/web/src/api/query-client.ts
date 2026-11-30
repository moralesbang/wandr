import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // A 4xx won't change by asking again; a 5xx or a dropped connection might. Offline,
      // asking again only keeps the visitor waiting.
      retry: (failureCount, error) =>
        navigator.onLine && failureCount < 2 && !(error instanceof ApiError && error.status < 500),
      // Offline, the default holds a request until the network returns, with a loading mark or
      // a spinning button meanwhile. Failing at once lets the screen say the visitor is offline.
      networkMode: 'always',
    },
    mutations: { networkMode: 'always' },
  },
})

// What the router hands every loader: the cache, reached only through factories.
export type DataContext = { queryClient: QueryClient }
