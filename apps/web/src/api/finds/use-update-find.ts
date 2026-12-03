import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { FindChanges } from '@wandr/contract'
import { api, unwrap } from '../client'
import { walkQueries } from '../walks/queries'
import { cacheWalkWhileSignedIn, walkMutationScope } from '../walks/walk-cache.utils'

export const useUpdateFind = (walkId: string, findId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: (changes: FindChanges) =>
      unwrap(
        api.PATCH('/api/walks/{walkId}/finds/{findId}', {
          params: { path: { walkId, findId } },
          body: changes,
        }),
      ),
    onSuccess: (walk) => {
      cacheWalkWhileSignedIn(queryClient, walk)
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { updateFind: mutate, isUpdating: isPending, error }
}
