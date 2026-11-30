import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './query-client'
import type { QueryProviderProps } from './query-provider.types'

export const QueryProvider = ({ children }: QueryProviderProps) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
)
