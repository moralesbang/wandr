export type FindFormProps = {
  initialNote?: string
  isSaving: boolean
  failed: boolean
  onSave: (note: string) => void
  onCancel: () => void
}
