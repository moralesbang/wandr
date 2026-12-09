import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '../client'
import { walkMutationScope, writeFindMutationWalk } from '../walks/walk-cache.utils'

export const useUploadFindPhoto = (walkId: string, findId: string) => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error, reset } = useMutation({
    scope: walkMutationScope(walkId),
    mutationFn: (photo: File) =>
      unwrap(
        api.PUT('/api/walks/{walkId}/finds/{findId}/photo', {
          params: { path: { walkId, findId } },
          body: { photo: photo.name },
          bodySerializer: () => {
            const form = new FormData()
            form.set('photo', photo)
            return form
          },
        }),
      ),
    onSuccess: (walk) => writeFindMutationWalk(queryClient, walk),
  })
  return { uploadFindPhoto: mutate, isUploading: isPending, error, resetUpload: reset }
}
