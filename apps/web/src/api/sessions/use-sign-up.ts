import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Credentials } from '@wandr/contract'
import { api, unwrap } from '../client'
import { announceSessionChange } from './session-channel.effects'
import { sessionQueries } from './queries'

export const useSignUp = () => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    mutationFn: (credentials: Credentials) =>
      unwrap(api.POST('/api/auth/sign-up', { body: credentials })),
    // A new account is signed in at once: its session goes where the guard reads it.
    onSuccess: (session) => {
      queryClient.setQueryData(sessionQueries.current().queryKey, session)
      announceSessionChange()
    },
  })
  return { signUp: mutate, isSigningUp: isPending, error }
}
