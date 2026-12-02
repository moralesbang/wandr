import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { NewWalk } from '@wandr/contract'
import { useEffect, useRef, useState } from 'react'
import { useCreateWalk } from '@/api/walks/use-create-walk'
import { FormField } from '@/components/form-field'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { addFindState, newWalkFields } from './new-walk-form.constants'
import { SaveFailedAlert } from './save-failed-alert'
import { todayOf } from './today.utils'

export const NewWalkForm = () => {
  const navigate = useNavigate()
  const { createWalk, isCreating, error } = useCreateWalk()
  const inputs = useRef<Partial<Record<(typeof newWalkFields)[number], HTMLInputElement>>>({})
  const alert = useRef<HTMLDivElement>(null)
  const sending = useRef(false)
  const [today] = useState(() => todayOf(new Date()))

  const form = useForm({
    defaultValues: { title: '', date: today },
    // Why: SPEC-walk-screen D3
    validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
    onSubmit: ({ value }) => {
      // Why: SPEC-walk-screen D3
      if (sending.current) return
      sending.current = true
      createWalk(value, {
        onSettled: () => {
          sending.current = false
        },
        // Why: SPEC-walk-screen D3, SPEC-walk-screen D6
        onSuccess: (walk) =>
          navigate({
            to: '/walks/$walkId',
            params: { walkId: walk.id },
            replace: true,
            state: addFindState,
          }),
      })
    },
    // Why: DEC-WEB-013
    canSubmitWhenInvalid: true,
    onSubmitInvalid: ({ value }) => {
      const first = newWalkFields.find(
        (name) => !NewWalk.shape[name].safeParse(value[name]).success,
      )
      if (first) inputs.current[first]?.focus()
    },
  })

  useEffect(() => {
    if (error) alert.current?.focus()
  }, [error])

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup className="gap-3">
        {error && <SaveFailedAlert ref={alert} onRetry={() => void form.handleSubmit()} />}
        <form.Field name="title" validators={{ onDynamic: NewWalk.shape.title }}>
          {(field) => (
            <FormField
              name="title"
              label="Title"
              type="text"
              autoComplete="off"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
              errors={field.state.meta.errors}
              inputRef={(element) => {
                if (element) inputs.current.title = element
              }}
            />
          )}
        </form.Field>
        <form.Field name="date" validators={{ onDynamic: NewWalk.shape.date }}>
          {(field) => (
            <FormField
              name="date"
              label="Date"
              type="date"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
              errors={field.state.meta.errors}
              inputRef={(element) => {
                if (element) inputs.current.date = element
              }}
            />
          )}
        </form.Field>
        <Button type="submit" className="w-full" disabled={isCreating} aria-busy={isCreating}>
          {isCreating && <Spinner aria-hidden className="size-5" />}
          Save
        </Button>
      </FieldGroup>
    </form>
  )
}
