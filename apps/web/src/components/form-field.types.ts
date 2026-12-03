import type { KeyboardEventHandler } from 'react'

export type FormFieldProps = {
  name: string
  label: string
  type: 'email' | 'password' | 'text' | 'date'
  autoComplete?: string
  hideLabel?: boolean
  compact?: boolean
  inputClassName?: string
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>
  value: string
  onBlur: () => void
  onChange: (value: string) => void
  errors: Array<{ message?: string } | undefined>
  inputRef: (element: HTMLInputElement | null) => void
}
