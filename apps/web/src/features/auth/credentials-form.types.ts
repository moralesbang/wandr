import type { Credentials, ErrorBody } from '@wandr/contract'

export type Issue = NonNullable<ErrorBody['error']['issues']>[number]

export type CredentialsFormProps = {
  submitLabel: string
  passwordAutoComplete: 'current-password' | 'new-password'
  onSubmit: (credentials: Credentials) => void
  isSending: boolean
  // The failure of the last submit, as the data layer reports it.
  error: unknown
  // What the Alert says when the API gave no message of its own: a network failure or a 5xx.
  failureMessage: string
}
