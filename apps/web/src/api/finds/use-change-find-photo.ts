import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '../client'
import { walkQueries } from '../walks/queries'
import { cacheWalkWhileSignedIn, walkMutationScope } from '../walks/walk-cache.utils'
import type { FindPhotoChange } from './use-change-find-photo.types'

export const useChangeFindPhoto = (walkId: string, findId: string) => {
  const queryClient = useQueryClient()
  const { mutate, status, variables, reset } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: (change: FindPhotoChange) => {
      const params = { path: { walkId, findId } }
      if (change.kind === 'remove') {
        return unwrap(api.DELETE('/api/walks/{walkId}/finds/{findId}/photo', { params }))
      }
      const { photo } = change
      return unwrap(
        api.PUT('/api/walks/{walkId}/finds/{findId}/photo', {
          params,
          body: { photo: photo.name },
          bodySerializer: () => {
            const form = new FormData()
            form.set('photo', photo)
            return form
          },
        }),
      )
    },
    onSuccess: async (walk) => {
      await queryClient.cancelQueries({ queryKey: walkQueries.detail(walkId).queryKey })
      cacheWalkWhileSignedIn(queryClient, walk)
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { changePhoto: mutate, status, change: variables, resetChange: reset }
}
