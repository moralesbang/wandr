import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '../client'
import { walkMutationScope, writeFindMutationWalk } from '../walks/walk-cache.utils'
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
    onSuccess: (walk) => {
      return writeFindMutationWalk(queryClient, walk)
    },
  })
  return { changePhoto: mutate, status, change: variables, resetChange: reset }
}
