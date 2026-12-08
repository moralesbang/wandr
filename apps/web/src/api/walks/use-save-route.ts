import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { NewRoute } from '@wandr/contract'
import { api, unwrap } from '../client'
import { walkQueries } from './queries'
import { cacheWalkWhileSignedIn, walkMutationScope } from './walk-cache.utils'

export const useSaveRoute = (walkId: string) => {
  const queryClient = useQueryClient()
  const [error, setError] = useState<Error | null>(null)
  const { mutate, isPending, reset } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: (route: NewRoute) =>
      unwrap(api.PUT('/api/walks/{walkId}/route', { params: { path: { walkId } }, body: route })),
    onError: setError,
    onSuccess: (walk) => {
      setError(null)
      cacheWalkWhileSignedIn(queryClient, walk)
      return queryClient.invalidateQueries({ queryKey: walkQueries.list().queryKey })
    },
  })
  return {
    saveRoute: mutate,
    isSaving: isPending,
    error,
    resetSave: () => {
      setError(null)
      reset()
    },
  }
}
