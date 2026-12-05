import type { FindPhotoState } from './photo-selection.types'

export type FindPhotoProps = {
  state: FindPhotoState
  savedUrl?: string
  onPick: (file: File) => void
  remove?: { kind: 'allowed'; onRemove: () => void } | { kind: 'blocked' }
  disabled?: boolean
}
