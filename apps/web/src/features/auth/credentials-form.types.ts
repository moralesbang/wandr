import type { Credentials, ErrorBody } from '@wandr/contract'

export type Issue = NonNullable<ErrorBody['error']['issues']>[number]

export type CredentialsFormProps = {
  submitLabel: string
  passwordAutoComplete: 'current-password' | 'new-password'
  onSubmit: (credentials: Credentials) => void
  isSending: boolean
  error: unknown
  failureMessage: string
}
