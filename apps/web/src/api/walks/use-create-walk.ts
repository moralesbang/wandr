import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { NewWalk } from '@wandr/contract'
import { api, unwrap } from '../client'
import type { CreateWalkOptions } from './create-walk.types'
import { sessionQueries } from '../sessions/queries'
import { walkQueries } from './queries'

export const useCreateWalk = () => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    mutationFn: (walk: NewWalk) => unwrap(api.POST('/api/walks', { body: walk })),
    // Why: SPEC-walk-screen D2
    onSuccess: (walk) => {
      // Why: SPEC-walk-screen D11 — a session that expired mid-save must not repopulate the cleared cache
      if (queryClient.getQueryData(sessionQueries.current().queryKey)) {
        queryClient.setQueryData(walkQueries.detail(walk.id).queryKey, walk)
      }
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return {
    createWalk: (walk: NewWalk, options?: CreateWalkOptions) => mutate(walk, options),
    isCreating: isPending,
    error,
  }
}
