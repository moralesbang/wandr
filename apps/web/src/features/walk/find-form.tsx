import { useForm } from '@tanstack/react-form'
import { NewFind } from '@wandr/contract'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { findFormTitle, noteHint } from './find-form.constants'
import type { FindFormProps } from './find-form.types'
import { SaveFailedAlert } from './save-failed-alert'

export const FindForm = ({
  initialNote = '',
  isSaving,
  failed,
  onSave,
  onCancel,
}: FindFormProps) => {
  const [opener] = useState(() => document.activeElement)
  const noteInput = useRef<HTMLTextAreaElement>(null)
  const alert = useRef<HTMLDivElement>(null)
  const sending = useRef(false)

  const form = useForm({
    defaultValues: { note: initialNote },
    onSubmit: ({ value }) => {
      if (sending.current || value.note.trim() === '') return
      sending.current = true
      onSave(value.note.trim())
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
        if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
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
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? 'note-error' : undefined}
                />
                <FieldError id="note-error" errors={field.state.meta.errors} />
              </Field>
            )
          }}
        </form.Field>
        <form.Subscribe selector={(state) => state.values.note.trim() === ''}>
          {(empty) => (
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={empty || isSaving} aria-busy={isSaving}>
                {isSaving && <Spinner aria-hidden className="size-5" />}
                Save
              </Button>
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              {empty && <FieldDescription>{noteHint}</FieldDescription>}
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}
