import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueries } from '@/api/sessions/queries'
import { SignUpScreen } from '@/features/auth/sign-up-screen'

// Sign up ignores `redirect`: a new account has no page to return to, so it always lands on
// the journal.
export const Route = createFileRoute('/sign-up')({
  staticData: { title: 'Sign up' },
  beforeLoad: async ({ context }) => {
    // A session check that fails still shows the form: the API decides once the credentials
    // arrive, and a page that only says it didn't load would leave no way in.
    const session = await context.queryClient
      .ensureQueryData(sessionQueries.current())
      .catch(() => null)
    if (session) throw redirect({ to: '/' })
  },
  component: SignUpScreen,
})
