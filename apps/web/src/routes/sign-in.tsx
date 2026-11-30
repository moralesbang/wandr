import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueries } from '@/api/sessions/queries'
import { SignInScreen } from '@/features/auth/sign-in-screen'
import { safeRedirect } from '@/lib/safe-redirect'

export const Route = createFileRoute('/sign-in')({
  staticData: { title: 'Sign in' },
  // The key is always returned, `undefined` included: the router lays this result over the
  // address's own search, so leaving the key out would let a rejected value through.
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: safeRedirect(search.redirect),
  }),
  beforeLoad: async ({ context, search }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueries.current())
    if (session) throw redirect({ href: search.redirect ?? '/' })
  },
  component: SignInScreen,
})
