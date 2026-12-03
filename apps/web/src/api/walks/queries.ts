import { queryOptions } from '@tanstack/react-query'
import { api, unwrap } from '../client'

export const walkQueries = {
  all: () => ['walks'] as const,
  list: () =>
    queryOptions({
      queryKey: [...walkQueries.all(), 'list'] as const,
      queryFn: () => unwrap(api.GET('/api/walks')),
    }),
  detail: (walkId: string) =>
    queryOptions({
      queryKey: [...walkQueries.all(), 'detail', walkId] as const,
      queryFn: () => unwrap(api.GET('/api/walks/{walkId}', { params: { path: { walkId } } })),
    }),
}
