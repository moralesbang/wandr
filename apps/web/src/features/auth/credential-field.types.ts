import type { FieldName } from './credentials.types'

export type CredentialFieldProps = {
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
