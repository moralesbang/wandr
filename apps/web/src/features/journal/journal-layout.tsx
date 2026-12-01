import { Link, Outlet, useMatches, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, LogOut } from 'lucide-react'
import { useSignOut } from '@/api/sessions/use-sign-out'
import { MainLandmark } from '@/components/main-landmark'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useFailedOffline } from '@/lib/hooks/use-failed-offline'
import { OFFLINE_RETRY } from '@/lib/offline.constants'
import { cn } from '@/lib/utils'

export const JournalLayout = () => {
  const navigate = useNavigate()
  const { signOut, isSigningOut, error } = useSignOut()
  const failedOffline = useFailedOffline(error)
  // Why: SPEC-walk-screen D5
  const { onJournalHome, onWalk } = useMatches({
    select: (matches) => {
      const last = matches.at(-1)
      return {
        onJournalHome: last?.fullPath === '/',
        onWalk:
          last?.routeId === '/_journal/walks/$walkId' &&
          (last.status === 'pending' || last.status === 'success'),
      }
    },
  })

  return (
    <div className={cn('relative flex flex-col', onWalk ? 'h-dvh' : 'min-h-screen')}>
      <header
        className={cn(
          'flex items-center justify-between border-b py-1 pr-1 pl-4',
          onWalk && 'md:absolute md:top-0 md:right-0 md:z-10 md:w-panel md:border-l',
        )}
      >
        {onJournalHome ? (
          <p className="type-heading">Wandr</p>
        ) : (
          <Button variant="ghost" asChild>
            <Link to="/">
              <ArrowLeft aria-hidden />
              Journal
            </Link>
          </Button>
        )}
        <Button
          variant="ghost"
          disabled={isSigningOut}
          // Why: SPEC-auth-screens D4
          onClick={() => signOut({ onSuccess: () => navigate({ to: '/sign-in' }) })}
        >
          {isSigningOut ? <Spinner aria-hidden className="size-5" /> : <LogOut aria-hidden />}
          Sign out
        </Button>
      </header>
      {error && (
        <div className="px-4 pt-4">
          <Alert variant="destructive">
            <AlertDescription className="text-current">
              {failedOffline ? OFFLINE_RETRY : "Couldn't sign out. Try again."}
            </AlertDescription>
          </Alert>
        </div>
      )}
      <MainLandmark className="flex flex-1 flex-col">
        <Outlet />
      </MainLandmark>
    </div>
  )
}
