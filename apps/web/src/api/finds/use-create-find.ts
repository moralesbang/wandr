import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { NewFind } from '@wandr/contract'
import { api, unwrap } from '../client'
import { walkQueries } from '../walks/queries'
import { cacheWalkWhileSignedIn, walkMutationScope } from '../walks/walk-cache.utils'

export const useCreateFind = (walkId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error, reset } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: (find: NewFind) =>
      unwrap(api.POST('/api/walks/{walkId}/finds', { params: { path: { walkId } }, body: find })),
    onSuccess: (walk) => {
      cacheWalkWhileSignedIn(queryClient, walk)
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { createFind: mutate, isCreating: isPending, error, resetCreate: reset }
}
