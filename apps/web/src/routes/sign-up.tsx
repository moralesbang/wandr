import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueries } from '@/api/sessions/queries'
import { SignUpScreen } from '@/features/auth/sign-up-screen'

// Sign up ignores `redirect`: a new account has no page to return to, so it always lands on
// the journal.
export const Route = createFileRoute('/sign-up')({
  staticData: { title: 'Sign up' },
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueries.current())
    if (session) throw redirect({ to: '/' })
  },
  component: SignUpScreen,
})
