import { useOnline } from '@/lib/hooks/use-online'
import { OFFLINE } from '@/lib/offline.constants'

export const OfflineBanner = () => {
  const online = useOnline()
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-panel justify-center"
    >
      {!online && (
        <p className="rounded-md bg-foreground px-4 py-3 type-small text-background shadow-md">
          {OFFLINE}
        </p>
      )}
    </div>
  )
}
