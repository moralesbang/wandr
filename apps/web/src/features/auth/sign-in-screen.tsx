import { useNavigate, useSearch } from '@tanstack/react-router'
import { useSignIn } from '@/api/sessions/use-sign-in'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { CredentialsForm } from './credentials-form'

export const SignInScreen = () => {
  // Already checked by the route's `validateSearch`: same origin, and not a sign-in page.
  const { redirect } = useSearch({ from: '/sign-in' })
  const navigate = useNavigate()
  const { signIn, error } = useSignIn()

  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-background px-4 py-12">
      <img src="/favicon.svg" alt="" width={48} height={48} className="size-12" />
      <Card className="w-full max-w-panel">
        <CardHeader>
          <h1 className="type-title">Sign in</h1>
        </CardHeader>
        <CardContent>
          <CredentialsForm
            submitLabel="Sign in"
            passwordAutoComplete="current-password"
            error={error}
            onSubmit={(credentials) =>
              signIn(credentials, { onSuccess: () => navigate({ href: redirect ?? '/' }) })
            }
          />
        </CardContent>
      </Card>
    </main>
  )
}
