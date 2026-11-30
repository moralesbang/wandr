import { useForm } from '@tanstack/react-form'
import { Credentials, type ErrorBody } from '@wandr/contract'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

type Issue = NonNullable<ErrorBody['error']['issues']>[number]

type CredentialsFormProps = {
  submitLabel: string
  passwordAutoComplete: 'current-password' | 'new-password'
  onSubmit: (credentials: Credentials) => void
  // The failure of the last submit, as the data layer reports it.
  error: unknown
}

// Server issues name their field by `path`; an empty path is about the form as a whole.
const issuesOf = (error: unknown): Issue[] => {
  if (typeof error !== 'object' || error === null || !('body' in error)) return []
  return (error.body as ErrorBody | undefined)?.error.issues ?? []
}

const messagesAt = (issues: Issue[], path: string | undefined) =>
  issues
    .filter((issue) => (path === undefined ? issue.path.length === 0 : issue.path[0] === path))
    .map((issue) => ({ message: issue.message }))

// Sign in and Sign up share this form: the fields, the client-side check with the contract's
// own schema, and the API's answer mapped onto the fields it names.
export const CredentialsForm = ({
  submitLabel,
  passwordAutoComplete,
  onSubmit,
  error,
}: CredentialsFormProps) => {
  const form = useForm({
    defaultValues: { email: '', password: '' },
    // What was typed is sent as typed: the API trims and lowercases the email itself.
    onSubmit: ({ value }) => onSubmit(value),
  })
  const issues = issuesOf(error)
  const formMessages = messagesAt(issues, undefined)

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup className="gap-5">
        {formMessages.length > 0 && (
          <Alert variant="destructive">
            <AlertDescription className="text-current">
              {formMessages.map((issue) => issue.message).join(' ')}
            </AlertDescription>
          </Alert>
        )}
        <form.Field
          name="email"
          validators={{ onBlur: Credentials.shape.email, onSubmit: Credentials.shape.email }}
        >
          {(field) => {
            const errors = [...field.state.meta.errors, ...messagesAt(issues, 'email')]
            return (
              <Field data-invalid={errors.length > 0}>
                <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="email"
                  autoComplete="email"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={errors.length > 0}
                />
                <FieldError errors={errors} />
              </Field>
            )
          }}
        </form.Field>
        <form.Field
          name="password"
          validators={{ onBlur: Credentials.shape.password, onSubmit: Credentials.shape.password }}
        >
          {(field) => {
            const errors = [...field.state.meta.errors, ...messagesAt(issues, 'password')]
            return (
              <Field data-invalid={errors.length > 0}>
                <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="password"
                  autoComplete={passwordAutoComplete}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={errors.length > 0}
                />
                <FieldError errors={errors} />
              </Field>
            )
          }}
        </form.Field>
        <Button type="submit" className="w-full">
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  )
}
