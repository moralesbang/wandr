import { Link, useRouter } from '@tanstack/react-router'
import { PageFrame } from '@/components/page-frame'
import { Button } from '@/components/ui/button'
import { useOnline } from '@/lib/hooks/use-online'
import { OFFLINE } from '@/lib/offline.constants'
import { usePageTitle } from './use-page-title'

// Never shows the error itself: what failed is no use to a reader. Offline, it says that's
// why, and Try again works once the connection is back.
export const ErrorScreen = () => {
  const router = useRouter()
  const online = useOnline()
  usePageTitle(online ? "Page didn't load" : "You're offline")
  return (
    <PageFrame className="mx-auto w-full max-w-measure items-start justify-center gap-6 px-4 py-12">
      {online ? (
        <h1 className="type-title">This page didn't load.</h1>
      ) : (
        <div className="flex flex-col gap-2">
          <h1 className="type-title">{OFFLINE}</h1>
          <p className="text-muted-foreground">Connect and try again.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => router.invalidate()}>Try again</Button>
        <Button variant="outline" asChild>
          <Link to="/">Back to the start</Link>
        </Button>
      </div>
    </PageFrame>
  )
}
