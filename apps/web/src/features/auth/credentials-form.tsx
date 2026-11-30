import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Credentials, type ErrorBody } from '@wandr/contract'
import { useEffect, useRef } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { OFFLINE_RETRY, useFailedOffline } from '@/lib/hooks/use-online'

type Issue = NonNullable<ErrorBody['error']['issues']>[number]

type CredentialsFormProps = {
  submitLabel: string
  passwordAutoComplete: 'current-password' | 'new-password'
  onSubmit: (credentials: Credentials) => void
  isSending: boolean
  error: unknown
  failureMessage: string
}

const bodyOf = (error: unknown): ErrorBody | undefined =>
  typeof error === 'object' && error !== null && 'body' in error
    ? (error.body as ErrorBody | undefined)
    : undefined

// Why: SPEC-auth-screens D6
const formMessageOf = (
  error: unknown,
  issues: Issue[],
  failureMessage: string,
  failedOffline: boolean,
) => {
  if (!error) return undefined
  if (failedOffline) return OFFLINE_RETRY
  if (issues.length > 0) {
    const messages = issues.filter((issue) => issue.path.length === 0).map((i) => i.message)
    return messages.length > 0 ? messages.join(' ') : undefined
  }
  const body = bodyOf(error)
  return body?.error.code === 'too_many_requests' ? body.error.message : failureMessage
}

const fieldIssues = (issues: Issue[], name: string) =>
  issues.filter((issue) => issue.path[0] === name).map((issue) => ({ message: issue.message }))

// Why: SPEC-auth-screens D6
const fieldNames = ['email', 'password'] as const
type FieldName = (typeof fieldNames)[number]

type CredentialFieldProps = {
  name: FieldName
  label: string
  type: 'email' | 'password'
  autoComplete: string
  value: string
  onBlur: () => void
  onChange: (value: string) => void
  errors: Array<{ message?: string } | undefined>
  inputRef: (element: HTMLInputElement | null) => void
}

const CredentialField = ({
  name,
  label,
  errors,
  inputRef,
  onChange,
  ...input
}: CredentialFieldProps) => {
  const invalid = errors.length > 0
  const errorId = `${name}-error`
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Input
        ref={inputRef}
        id={name}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        {...input}
      />
      {/* Why: DEC-WEB-012 */}
      <div className="-mt-1 min-h-5">
        <FieldError id={errorId} errors={errors} />
      </div>
    </Field>
  )
}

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

  // Why: SPEC-auth-screens D6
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
