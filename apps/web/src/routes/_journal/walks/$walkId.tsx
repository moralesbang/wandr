import { createFileRoute } from '@tanstack/react-router'
import { walkQueries } from '@/api/walks/queries'
import { WalkNotFound } from '@/features/walk/walk-not-found'
import { WalkPending } from '@/features/walk/walk-pending'
import { WalkScreen } from '@/features/walk/walk-screen'

export const Route = createFileRoute('/_journal/walks/$walkId')({
  staticData: { title: 'Walk' },
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(walkQueries.detail(params.walkId)),
  pendingComponent: WalkPending,
  notFoundComponent: WalkNotFound,
  component: WalkScreen,
})
