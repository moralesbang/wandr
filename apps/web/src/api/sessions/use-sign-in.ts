import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Credentials } from '@wandr/contract'
import { api, unwrap } from '../client'
import { sessionQueries } from './queries'

export const useSignIn = () => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    mutationFn: (credentials: Credentials) =>
      unwrap(api.POST('/api/auth/sign-in', { body: credentials })),
    // The answer is the session: the guard reads it from the cache, with no second request.
    onSuccess: (session) => queryClient.setQueryData(sessionQueries.current().queryKey, session),
    // Offline, the default would hold the request until the network returns, with no answer
    // on the screen meanwhile; failing at once lets the form say it couldn't sign in.
    networkMode: 'always',
  })
  return { signIn: mutate, isSigningIn: isPending, error }
}
