import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { NewRoute } from '@wandr/contract'
import { api, unwrap } from '../client'
import { walkQueries } from './queries'
import { cacheWalkWhileSignedIn, walkMutationScope } from './walk-cache.utils'

export const useSaveRoute = (walkId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error, reset } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: (route: NewRoute) =>
      unwrap(api.PUT('/api/walks/{walkId}/route', { params: { path: { walkId } }, body: route })),
    onSuccess: (walk) => {
      cacheWalkWhileSignedIn(queryClient, walk)
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return { saveRoute: mutate, isSaving: isPending, error, resetSave: reset }
}
