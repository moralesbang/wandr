import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueries } from '@/api/sessions/queries'
import { SignUpScreen } from '@/features/auth/sign-up-screen'

export const Route = createFileRoute('/sign-up')({
  staticData: { title: 'Sign up' },
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient
      .ensureQueryData(sessionQueries.current())
      .catch(() => null)
    if (session) throw redirect({ to: '/' })
  },
  component: SignUpScreen,
})
