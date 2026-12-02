import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { WalkChanges } from '@wandr/contract'
import { api, unwrap } from '../client'
import { sessionQueries } from '../sessions/queries'
import { walkQueries } from './queries'

export const useUpdateWalk = (walkId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    // Why: SPEC-walk-screen D2
    scope: { id: `walk-${walkId}` },
    mutationFn: (changes: WalkChanges) =>
      unwrap(api.PATCH('/api/walks/{walkId}', { params: { path: { walkId } }, body: changes })),
    // Why: SPEC-walk-screen D2
    onSuccess: (walk) => {
      // Why: SPEC-walk-screen D11 — a session that expired mid-save must not repopulate the cleared cache
      if (queryClient.getQueryData(sessionQueries.current().queryKey)) {
        queryClient.setQueryData(walkQueries.detail(walk.id).queryKey, walk)
      }
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { updateWalk: mutate, isUpdating: isPending, error }
}
