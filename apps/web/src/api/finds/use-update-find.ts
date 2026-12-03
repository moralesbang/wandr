import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { FindChanges, Walk } from '@wandr/contract'
import { api, unwrap } from '../client'
import { walkQueries } from '../walks/queries'
import { cacheWalkWhileSignedIn, walkMutationScope } from '../walks/walk-cache.utils'

const isMove = (changes: FindChanges) => changes.lat !== undefined && changes.lng !== undefined

export const useUpdateFind = (walkId: string, findId: string) => {
  const queryClient = useQueryClient()
  const detailKey = walkQueries.detail(walkId).queryKey
  const { mutate, isPending, error, reset } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: (changes: FindChanges) =>
      unwrap(
        api.PATCH('/api/walks/{walkId}/finds/{findId}', {
          params: { path: { walkId, findId } },
          body: changes,
        }),
      ),
    onMutate: async (changes) => {
      if (!isMove(changes)) return { previous: undefined }
      await queryClient.cancelQueries({ queryKey: detailKey })
      const previous = queryClient.getQueryData<Walk>(detailKey)
      queryClient.setQueryData<Walk>(
        detailKey,
        (walk) =>
          walk && {
            ...walk,
            finds: walk.finds.map((find) => (find.id === findId ? { ...find, ...changes } : find)),
          },
      )
      return { previous }
    },
    onError: (_error, _changes, context) => {
      if (context?.previous) queryClient.setQueryData(detailKey, context.previous)
    },
    onSuccess: (walk) => {
      cacheWalkWhileSignedIn(queryClient, walk)
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { updateFind: mutate, isUpdating: isPending, error, resetUpdate: reset }
}
