import { NoteOrPhotoMessage } from '@wandr/contract'
import { useId, useRef } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { FieldDescription } from '@/components/ui/field'
import { photoAccept, photoHint } from './find-photo.constants'
import type { FindPhotoProps } from './find-photo.types'

export const FindPhoto = ({ state, savedUrl, onPick, remove, disabled }: FindPhotoProps) => {
  const fileInput = useRef<HTMLInputElement>(null)
  const hintId = useId()
  const removeHintId = useId()
  const busy = disabled || state.kind === 'preparing' || state.kind === 'uploading'
  const showSelected =
    state.kind === 'selected' ||
    state.kind === 'uploading' ||
    (state.kind === 'failed' && !savedUrl)
  const photoUrl = showSelected ? state.url : savedUrl
  const hasPhoto = photoUrl !== undefined

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={fileInput}
        type="file"
        accept={photoAccept}
        aria-label="Photo"
        hidden
        onChange={(event) => {
          const picked = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (picked) onPick(picked)
        }}
      />
      {state.kind === 'preparing' && (
        <div role="status" aria-label="Loading">
          <Skeleton className="h-48 w-full" />
        </div>
      )}
      {photoUrl && state.kind !== 'preparing' && (
        <div className="relative overflow-hidden rounded-md bg-muted">
          <img
            src={photoUrl}
            alt={showSelected ? 'Selected photo' : 'Find photo'}
            className="max-h-80 w-full object-contain"
          />
          {state.kind === 'uploading' && (
            <div
              role="status"
              className="absolute inset-x-0 bottom-0 bg-card p-2 text-center type-label"
            >
              Uploading…
            </div>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          aria-describedby={hasPhoto ? undefined : hintId}
          onClick={() => fileInput.current?.click()}
        >
          {hasPhoto ? 'Replace' : 'Add photo'}
        </Button>
        {remove && (
          <Button
            type="button"
            variant="outline"
            disabled={busy || remove.kind === 'blocked'}
            aria-describedby={remove.kind === 'blocked' ? removeHintId : undefined}
            onClick={remove.kind === 'allowed' ? remove.onRemove : undefined}
          >
            Remove
          </Button>
        )}
      </div>
      {!hasPhoto && <FieldDescription id={hintId}>{photoHint}</FieldDescription>}
      {remove?.kind === 'blocked' && (
        <FieldDescription id={removeHintId}>{NoteOrPhotoMessage}</FieldDescription>
      )}
      {state.kind === 'invalid' && (
        <Alert variant="destructive">
          <AlertDescription className="text-current">{state.message}</AlertDescription>
        </Alert>
      )}
      {state.kind === 'failed' && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center gap-2 text-current">
            The photo didn't upload.
            <Button
              type={state.retry ? 'button' : 'submit'}
              variant="outline"
              onClick={state.retry}
              disabled={disabled}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
