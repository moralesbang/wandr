import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { useSignIn } from '@/api/sessions/use-sign-in'
import { Button } from '@/components/ui/button'
import { AuthPanel } from './auth-panel'
import { CredentialsForm } from './credentials-form'

export const SignInScreen = () => {
  // Already checked by the route's `validateSearch`: same origin, and not a sign-in page.
  const { redirect } = useSearch({ from: '/sign-in' })
  const navigate = useNavigate()
  const { signIn, isSigningIn, error } = useSignIn()

  return (
    <AuthPanel
      title="Sign in"
      footer={
        <>
          No account yet?
          <Button asChild variant="link" className="px-2">
            <Link to="/sign-up">Sign up</Link>
          </Button>
        </>
      }
    >
      <CredentialsForm
        submitLabel="Sign in"
        passwordAutoComplete="current-password"
        isSending={isSigningIn}
        error={error}
        failureMessage="Couldn't sign you in. Try again."
        onSubmit={(credentials) =>
          signIn(credentials, { onSuccess: () => navigate({ href: redirect ?? '/' }) })
        }
      />
    </AuthPanel>
  )
}
