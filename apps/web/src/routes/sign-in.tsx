import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueries } from '@/api/sessions/queries'
import { SignInScreen } from '@/features/auth/sign-in-screen'
import { safeRedirect } from '@/lib/safe-redirect.utils'

export const Route = createFileRoute('/sign-in')({
  staticData: { title: 'Sign in' },
  // Why: DEC-WEB-022
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: safeRedirect(search.redirect, location.origin),
  }),
  beforeLoad: async ({ context, search }) => {
    // Why: SPEC-auth-screens D3
    const session = await context.queryClient
      .ensureQueryData(sessionQueries.current())
      .catch(() => null)
    if (session) throw redirect({ href: search.redirect ?? '/' })
  },
  component: SignInScreen,
})
