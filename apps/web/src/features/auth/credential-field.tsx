import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { CredentialFieldProps } from './credential-field.types'

export const CredentialField = ({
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
      {/* The line is kept even when empty, so an error appearing or clearing never moves the
          fields and the button below it. */}
      <div className="-mt-1 min-h-5">
        <FieldError id={errorId} errors={errors} />
      </div>
    </Field>
  )
}
