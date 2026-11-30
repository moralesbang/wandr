import { Link, useNavigate } from '@tanstack/react-router'
import { useSignUp } from '@/api/sessions/use-sign-up'
import { Button } from '@/components/ui/button'
import { AuthPanel } from './auth-panel'
import { CredentialsForm } from './credentials-form'

export const SignUpScreen = () => {
  const navigate = useNavigate()
  const { signUp, error } = useSignUp()

  return (
    <AuthPanel
      title="Sign up"
      footer={
        <>
          Have an account?
          <Button asChild variant="link" className="px-2">
            <Link to="/sign-in">Sign in</Link>
          </Button>
        </>
      }
    >
      <CredentialsForm
        submitLabel="Sign up"
        passwordAutoComplete="new-password"
        error={error}
        onSubmit={(credentials) => signUp(credentials, { onSuccess: () => navigate({ to: '/' }) })}
      />
    </AuthPanel>
  )
}
