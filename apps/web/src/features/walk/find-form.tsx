import { useForm } from '@tanstack/react-form'
import { NewFind } from '@wandr/contract'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { findFormTitle, noteHint } from './find-form.constants'
import type { FindFormProps } from './find-form.types'
import { SaveFailedAlert } from './save-failed-alert'
import { useOpener } from './use-opener'

export const FindForm = ({
  initialNote = '',
  isSaving,
  failed,
  allowEmpty = false,
  saveBlocked = false,
  children,
  onNoteChange,
  onSave,
  onCancel,
}: FindFormProps) => {
  const focusOpener = useOpener()
  const noteInput = useRef<HTMLTextAreaElement>(null)
  const alert = useRef<HTMLDivElement>(null)
  const sending = useRef(false)

  const form = useForm({
    defaultValues: { note: initialNote },
    onSubmit: ({ value }) => {
      const note = value.note.trim()
      if (sending.current || saveBlocked || (!allowEmpty && note === '')) return
      sending.current = true
      onSave(note)
    },
  })

  useEffect(() => {
    noteInput.current?.focus()
  }, [])

  useEffect(() => {
    if (!isSaving) sending.current = false
  }, [isSaving])

  useEffect(() => {
    if (failed) alert.current?.focus()
  }, [failed])

  return (
    <form
      noValidate
      aria-labelledby="find-form-title"
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        onCancel()
        focusOpener()
      }}
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup className="gap-3">
        <h2 id="find-form-title" className="type-title">
          {findFormTitle}
        </h2>
        {failed && <SaveFailedAlert ref={alert} onRetry={() => void form.handleSubmit()} />}
        <form.Field name="note" validators={{ onChange: NewFind.shape.note }}>
          {(field) => {
            const invalid = field.state.meta.errors.length > 0
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="note">Note</FieldLabel>
                <Textarea
                  ref={noteInput}
                  id="note"
                  name="note"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    const note = event.target.value
                    field.handleChange(note)
                    onNoteChange?.(note)
                  }}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? 'note-error' : undefined}
                />
                <FieldError id="note-error" errors={field.state.meta.errors} />
              </Field>
            )
          }}
        </form.Field>
        {children}
        <form.Subscribe selector={(state) => state.values.note.trim() === ''}>
          {(empty) => (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                disabled={(empty && !allowEmpty) || isSaving || saveBlocked}
                aria-busy={isSaving}
              >
                {isSaving && <Spinner aria-hidden className="size-5" />}
                Save
              </Button>
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              {empty && !allowEmpty && <FieldDescription>{noteHint}</FieldDescription>}
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}
