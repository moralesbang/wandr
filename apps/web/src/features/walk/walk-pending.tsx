import { Skeleton } from '@/components/ui/skeleton'

export const WalkPending = () => (
  <div aria-busy="true" className="flex flex-1 flex-col gap-4 p-4">
    <span className="sr-only">Loading</span>
    <div aria-hidden className="flex flex-1 flex-col gap-4">
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="min-h-48 flex-1" />
      <Skeleton className="h-24" />
    </div>
  </div>
)
