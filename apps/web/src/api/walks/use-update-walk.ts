import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { WalkChanges } from '@wandr/contract'
import { api, unwrap } from '../client'
import { sessionQueries } from '../sessions/queries'
import { walkQueries } from './queries'

export const useUpdateWalk = (walkId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    // Why: DEC-WEB-043
    scope: { id: `walk-${walkId}` },
    mutationFn: (changes: WalkChanges) =>
      unwrap(api.PATCH('/api/walks/{walkId}', { params: { path: { walkId } }, body: changes })),
    // Why: DEC-WEB-044
    onSuccess: (walk) => {
      // Why: DEC-WEB-056
      if (queryClient.getQueryData(sessionQueries.current().queryKey)) {
        queryClient.setQueryData(walkQueries.detail(walk.id).queryKey, walk)
      }
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { updateWalk: mutate, isUpdating: isPending, error }
}
