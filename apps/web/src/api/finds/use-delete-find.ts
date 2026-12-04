import { isNotFound } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Walk } from '@wandr/contract'
import { api, unwrap } from '../client'
import { walkQueries } from '../walks/queries'
import { walkMutationScope } from '../walks/walk-cache.utils'

export const useDeleteFind = (walkId: string, findId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: async () => {
      try {
        await unwrap(
          api.DELETE('/api/walks/{walkId}/finds/{findId}', {
            params: { path: { walkId, findId } },
          }),
        )
      } catch (failure) {
        if (!isNotFound(failure)) throw failure
      }
    },
    onSuccess: () => {
      queryClient.setQueryData<Walk>(
        walkQueries.detail(walkId).queryKey,
        (walk) =>
          walk && {
            ...walk,
            finds: walk.finds.filter(({ id }) => id !== findId),
          },
      )
      return queryClient.invalidateQueries({
        queryKey: walkQueries.list().queryKey,
      })
    },
  })
  return { deleteFind: mutate, isDeleting: isPending, error }
}
