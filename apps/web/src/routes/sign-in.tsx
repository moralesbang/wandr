import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueries } from '@/api/sessions/queries'
import { SignInScreen } from '@/features/auth/sign-in-screen'
import { safeRedirect } from '@/lib/safe-redirect.utils'

export const Route = createFileRoute('/sign-in')({
  staticData: { title: 'Sign in' },
  // The key is always returned, `undefined` included: the router lays this result over the
  // address's own search, so leaving the key out would let a rejected value through.
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: safeRedirect(search.redirect, location.origin),
  }),
  beforeLoad: async ({ context, search }) => {
    // A session check that fails still shows the form: the API decides once the credentials
    // arrive, and a page that only says it didn't load would leave no way in.
    const session = await context.queryClient
      .ensureQueryData(sessionQueries.current())
      .catch(() => null)
    if (session) throw redirect({ href: search.redirect ?? '/' })
  },
  component: SignInScreen,
})
