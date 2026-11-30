import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueries } from '@/api/sessions/queries'
import { JournalLayout } from '@/features/journal/journal-layout'

// Every journal route sits under this layout, so its guard covers them all.
export const Route = createFileRoute('/_journal')({
  staticData: { title: 'Journal' },
  beforeLoad: async ({ context, location }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueries.current())
    if (!session) throw redirect({ to: '/sign-in', search: { redirect: location.href } })
  },
  component: JournalLayout,
})
