import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '../client'
import { walkMutationScope, writeFindMutationWalk } from '../walks/walk-cache.utils'

export const useRemoveFindPhoto = (walkId: string, findId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error, reset } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: () =>
      unwrap(
        api.DELETE('/api/walks/{walkId}/finds/{findId}/photo', {
          params: { path: { walkId, findId } },
        }),
      ),
    onSuccess: (walk) => writeFindMutationWalk(queryClient, walk),
  })
  return { removeFindPhoto: mutate, isRemoving: isPending, error, resetRemove: reset }
}
