import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { WalkChanges } from '@wandr/contract'
import { api, unwrap } from '../client'
import { walkQueries } from './queries'
import { cacheWalkWhileSignedIn, walkMutationScope } from './walk-cache.utils'

export const useUpdateWalk = (walkId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: (changes: WalkChanges) =>
      unwrap(api.PATCH('/api/walks/{walkId}', { params: { path: { walkId } }, body: changes })),
    onSuccess: (walk) => {
      cacheWalkWhileSignedIn(queryClient, walk)
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { updateWalk: mutate, isUpdating: isPending, error }
}
