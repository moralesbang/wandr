import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { FormFieldProps } from './form-field.types'

export const FormField = ({
  name,
  label,
  errors,
  hideLabel,
  compact,
  inputClassName,
  inputRef,
  onChange,
  ...input
}: FormFieldProps) => {
  const invalid = errors.length > 0
  const errorId = `${name}-error`
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={name} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </FieldLabel>
      <Input
        ref={inputRef}
        id={name}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        className={inputClassName}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        {...input}
      />
      {/* Why: DEC-WEB-012 */}
      <div className={compact ? undefined : '-mt-1 min-h-5'}>
        <FieldError id={errorId} errors={errors} />
      </div>
    </Field>
  )
}
