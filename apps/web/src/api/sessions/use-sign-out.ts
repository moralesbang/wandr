import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '../client'
import { announceSessionChange } from './session-channel.effects'
import type { SignOutOptions } from './sign-out.types'

export const useSignOut = () => {
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => unwrap(api.POST('/api/auth/sign-out')),
    // Nothing one account cached may outlive its session in the tab.
    onSuccess: () => {
      queryClient.clear()
      announceSessionChange()
    },
  })
  return {
    signOut: (options?: SignOutOptions) => mutate(undefined, options),
    isSigningOut: isPending,
    error,
  }
}
