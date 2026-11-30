import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Credentials } from '@wandr/contract'
import { api, unwrap } from '../client'
import { sessionQueries } from './queries'

export const useSignUp = () => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    mutationFn: (credentials: Credentials) =>
      unwrap(api.POST('/api/auth/sign-up', { body: credentials })),
    // A new account is signed in at once: its session goes where the guard reads it.
    onSuccess: (session) => queryClient.setQueryData(sessionQueries.current().queryKey, session),
    // As with sign-in: offline fails at once instead of waiting for the network.
    networkMode: 'always',
  })
  return { signUp: mutate, isSigningUp: isPending, error }
}
