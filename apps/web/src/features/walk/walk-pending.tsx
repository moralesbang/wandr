import { Skeleton } from '@/components/ui/skeleton'

// Why: SPEC-walk-screen D10
export const WalkPending = () => (
  <div
    aria-busy="true"
    className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_var(--spacing-panel)] md:grid-rows-[auto_minmax(0,1fr)]"
  >
    <span className="sr-only">Loading</span>
    <div
      aria-hidden
      className="flex flex-col gap-2 px-4 py-3 md:col-start-2 md:row-start-1 md:pt-16"
    >
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-5 w-1/3" />
    </div>
    <Skeleton aria-hidden className="rounded-none md:row-span-2" />
    <div
      aria-hidden
      className="flex flex-col gap-3 border-t px-4 py-3 md:col-start-2 md:row-start-2 md:border-l"
    >
      <Skeleton className="h-6 w-1/4" />
      <Skeleton className="h-12" />
      <Skeleton className="h-12" />
    </div>
  </div>
)
