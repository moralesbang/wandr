import { isNotFound } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '../client'
import { walkQueries } from './queries'

export const useDeleteWalk = () => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    // Why: SPEC-walk-screen D9
    mutationFn: async (walkId: string) => {
      try {
        await unwrap(api.DELETE('/api/walks/{walkId}', { params: { path: { walkId } } }))
      } catch (failure) {
        if (!isNotFound(failure)) throw failure
      }
    },
    // Why: SPEC-walk-screen D2, DEC-WEB-025
    onSuccess: (_data, walkId) => {
      queryClient.removeQueries({ queryKey: walkQueries.detail(walkId).queryKey })
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { deleteWalk: mutate, isDeleting: isPending, error }
}
