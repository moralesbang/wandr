import type { ReactNode } from 'react'

export type FindFormProps = {
  initialNote?: string
  isSaving: boolean
  failed: boolean
  allowEmpty?: boolean
  saveBlocked?: boolean
  children?: ReactNode
  onNoteChange?: (note: string) => void
  onSave: (note: string) => void
  onCancel: () => void
}
