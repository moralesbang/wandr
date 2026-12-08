import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '../client'
import { walkQueries } from '../walks/queries'
import { cacheWalkWhileSignedIn, walkMutationScope } from '../walks/walk-cache.utils'
import type { CreateFindInput } from './use-create-find.types'

export const useCreateFind = (walkId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error, reset, variables } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: async (input: CreateFindInput) => {
      const params = { path: { walkId } }
      if (input.kind === 'note') {
        const walk = await unwrap(
          api.POST('/api/walks/{walkId}/finds', { params, body: input.find }),
        )
        return { walk, findId: null }
      }
      const { lat, lng, note, photo } = input.find
      return unwrap(
        api.POST('/api/walks/{walkId}/finds/photo', {
          params,
          body: { lat: String(lat), lng: String(lng), note, photo: photo.name },
          bodySerializer: (body) => {
            const form = new FormData()
            form.set('lat', body.lat)
            form.set('lng', body.lng)
            if (body.note !== undefined) form.set('note', body.note)
            form.set('photo', photo)
            return form
          },
        }),
      )
    },
    onSuccess: async ({ walk }) => {
      await queryClient.cancelQueries({ queryKey: walkQueries.detail(walkId).queryKey })
      cacheWalkWhileSignedIn(queryClient, walk)
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { createFind: mutate, isCreating: isPending, error, resetCreate: reset, input: variables }
}
