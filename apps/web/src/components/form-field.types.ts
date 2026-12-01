export type FormFieldProps = {
  name: string
  label: string
  type: 'email' | 'password' | 'text' | 'date'
  autoComplete?: string
  value: string
  onBlur: () => void
  onChange: (value: string) => void
  errors: Array<{ message?: string } | undefined>
  inputRef: (element: HTMLInputElement | null) => void
}
