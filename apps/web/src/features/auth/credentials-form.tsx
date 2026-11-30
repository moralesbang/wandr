import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Credentials } from '@wandr/contract'
import { useEffect, useRef } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { useFailedOffline } from '@/lib/hooks/use-failed-offline'
import { CredentialField } from './credential-field'
import type { CredentialsFormProps } from './credentials-form.types'
import { bodyOf, fieldIssues, formMessageOf } from './credentials-form.utils'
import { fieldNames } from './credentials.constants'
import type { FieldName } from './credentials.types'

export const CredentialsForm = ({
  submitLabel,
  passwordAutoComplete,
  onSubmit,
  isSending,
  error,
  failureMessage,
}: CredentialsFormProps) => {
  const inputs = useRef<Partial<Record<FieldName, HTMLInputElement>>>({})
  const alert = useRef<HTMLDivElement>(null)

  const issues = bodyOf(error)?.error.issues ?? []
  const failedOffline = useFailedOffline(error)
  const formMessage = formMessageOf(error, issues, failureMessage, failedOffline)

  const form = useForm({
    defaultValues: { email: '', password: '' },
    // Why: SPEC-auth-screens D6
    validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
    // Why: SPEC-accounts-sessions D1
    onSubmit: ({ value }) => {
      if (!isSending) onSubmit(value)
    },
    // Why: DEC-WEB-013
    canSubmitWhenInvalid: true,
    onSubmitInvalid: ({ value }) => {
      const first = fieldNames.find(
        (name) => !Credentials.shape[name].safeParse(value[name]).success,
      )
      if (first) inputs.current[first]?.focus()
    },
  })

  useEffect(() => {
    if (!error) return
    const issuesNow = bodyOf(error)?.error.issues ?? []
    const first = fieldNames.find((name) => fieldIssues(issuesNow, name).length > 0)
    if (first) inputs.current[first]?.focus()
    else alert.current?.focus()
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
        {formMessage && (
          <Alert ref={alert} tabIndex={-1} variant="destructive">
            <AlertDescription className="text-current">{formMessage}</AlertDescription>
          </Alert>
        )}
        <form.Field name="email" validators={{ onDynamic: Credentials.shape.email }}>
          {(field) => (
            <CredentialField
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
              errors={[...field.state.meta.errors, ...fieldIssues(issues, 'email')]}
              inputRef={(element) => {
                if (element) inputs.current.email = element
              }}
            />
          )}
        </form.Field>
        <form.Field name="password" validators={{ onDynamic: Credentials.shape.password }}>
          {(field) => (
            <CredentialField
              name="password"
              label="Password"
              type="password"
              autoComplete={passwordAutoComplete}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
              errors={[...field.state.meta.errors, ...fieldIssues(issues, 'password')]}
              inputRef={(element) => {
                if (element) inputs.current.password = element
              }}
            />
          )}
        </form.Field>
        <Button type="submit" className="w-full" disabled={isSending} aria-busy={isSending}>
          {isSending && <Spinner aria-hidden className="size-5" />}
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  )
}
