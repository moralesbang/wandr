import { useRef } from 'react'
import { useCreateFind } from '@/api/finds/use-create-find'
import { FindForm } from './find-form'
import { FindPhoto } from './find-photo'
import type { FindPhotoState } from './photo-selection.types'
import type { NewFindFormProps } from './new-find-form.types'
import { usePhotoSelection } from './use-photo-selection'

export const NewFindForm = ({ walkId, at, onCancel, onOpenFind }: NewFindFormProps) => {
  const noteDraft = useRef('')
  const { selection, pick, clear } = usePhotoSelection()
  const { createFind, isCreating, error, resetCreate, input } = useCreateFind(walkId)
  const photo = selection.kind === 'selected' ? selection.file : null
  let photoState: FindPhotoState = selection
  if (selection.kind === 'selected' && input?.kind === 'photo') {
    if (isCreating) photoState = { kind: 'uploading', url: selection.url }
    else if (error) photoState = { kind: 'failed', url: selection.url }
  }

  return (
    <FindForm
      isSaving={isCreating}
      failed={error !== null && input?.kind === 'note'}
      allowEmpty={photo !== null}
      saveBlocked={selection.kind === 'preparing'}
      onNoteChange={(note) => {
        noteDraft.current = note
      }}
      onSave={(note) => {
        const find = { lat: at.lat, lng: at.lng, note }
        createFind(photo ? { kind: 'photo', find: { ...find, photo } } : { kind: 'note', find }, {
          onSuccess: ({ findId }) => {
            if (findId === null) {
              onCancel()
              return
            }
            const latest = noteDraft.current
            onOpenFind(findId, latest.trim() === note ? undefined : latest)
          },
        })
      }}
      onCancel={onCancel}
    >
      <FindPhoto
        state={photoState}
        disabled={isCreating}
        onPick={(file) => {
          resetCreate()
          void pick(file)
        }}
        remove={
          photo
            ? {
                kind: 'allowed',
                onRemove: () => {
                  resetCreate()
                  clear()
                },
              }
            : undefined
        }
      />
    </FindForm>
  )
}
