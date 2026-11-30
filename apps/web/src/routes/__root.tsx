import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import type { DataContext } from '@/api/query-client'
import { OfflineBanner } from '@/features/app-shell/offline-banner'
import { PageTitleHost } from '@/features/app-shell/page-title-host'

const RootLayout = () => (
  <PageTitleHost>
    <Outlet />
    <OfflineBanner />
  </PageTitleHost>
)

export const Route = createRootRouteWithContext<DataContext>()({
  staticData: { title: 'Wandr' },
  component: RootLayout,
})
