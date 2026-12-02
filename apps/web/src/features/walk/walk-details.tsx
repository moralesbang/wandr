import { useForm, type AnyFieldApi } from '@tanstack/react-form'
import { isNotFound } from '@tanstack/react-router'
import type { WalkChanges } from '@wandr/contract'
import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useUpdateWalk } from '@/api/walks/use-update-walk'
import { FormField } from '@/components/form-field'
import { detailFields, detailNames } from './walk-details.constants'
import type { DetailField, WalkDetailsProps } from './walk-details.types'
import { changesOf, issueOf } from './walk-details.utils'
import { SaveFailedAlert } from './save-failed-alert'

// Why: SPEC-walk-screen D4
export const WalkDetails = ({ walk }: WalkDetailsProps) => {
  const { updateWalk, error } = useUpdateWalk(walk.id)
  const requested = useRef<WalkChanges>({})
  const form = useForm({ defaultValues: { title: walk.title, date: walk.date } })

  // Why: SPEC-walk-screen D4
  if (isNotFound(error)) throw error

  useEffect(() => {
    if (error) requested.current = {}
  }, [error])

  // Why: SPEC-walk-screen D4
  useEffect(() => {
    for (const name of detailNames) {
      if (form.getFieldValue(name).trim() === walk[name]) form.setFieldValue(name, walk[name])
    }
  }, [form, walk])

  const save = (names: readonly DetailField[]) => {
    const changes = changesOf(form.state.values, { ...walk, ...requested.current }, names)
    if (Object.keys(changes).length === 0) return
    requested.current = { ...requested.current, ...changes }
    updateWalk(changes)
  }

  const onKeyDown = (field: AnyFieldApi, name: DetailField) => (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      field.handleBlur()
      save([name])
    }
    if (event.key === 'Escape') {
      delete requested.current[name]
      form.resetField(name)
      field.setValue(walk[name])
    }
  }

  return (
    <div className="flex flex-col gap-1 px-4 py-3 md:col-start-2 md:row-start-1 md:pt-16">
      <h1 className="sr-only">{walk.title}</h1>
      {error && <SaveFailedAlert onRetry={() => save(detailNames)} />}
      {detailFields.map(({ name, label, type, className }) => (
        <form.Field
          key={name}
          name={name}
          validators={{ onBlur: ({ value }) => issueOf(name, value) }}
        >
          {(field) => (
            <FormField
              name={name}
              label={label}
              type={type}
              hideLabel
              compact
              inputClassName={className}
              autoComplete="off"
              value={field.state.value}
              onBlur={() => {
                field.handleBlur()
                // Why: SPEC-walk-screen D4
                save(error ? detailNames : [name])
              }}
              onChange={field.handleChange}
              onKeyDown={onKeyDown(field, name)}
              errors={field.state.meta.errors}
              inputRef={() => undefined}
            />
          )}
        </form.Field>
      ))}
    </div>
  )
}
