import type { QueryClient } from '@tanstack/react-query'
import type { Walk } from '@wandr/contract'
import { sessionQueries } from '../sessions/queries'
import { walkQueries } from './queries'

export const walkMutationScope = (walkId: string) => ({ id: `walk-${walkId}` })

export const cacheWalkWhileSignedIn = (queryClient: QueryClient, walk: Walk) => {
  if (queryClient.getQueryData(sessionQueries.current().queryKey)) {
    queryClient.setQueryData(walkQueries.detail(walk.id).queryKey, walk)
  }
}

export const writeFindMutationWalk = async (queryClient: QueryClient, walk: Walk) => {
  await queryClient.cancelQueries({ queryKey: walkQueries.detail(walk.id).queryKey })
  cacheWalkWhileSignedIn(queryClient, walk)
  return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
}
