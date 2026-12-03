import './index.css'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { queryClient } from './api/query-client'
import { QueryProvider } from './api/query-provider'
import { onSessionExpired } from './api/sessions/session-expiry.effects'
import { onSessionChangeElsewhere } from './api/sessions/session-channel.effects'
import { ErrorScreen } from './features/app-shell/error-screen'
import { LoadingMark } from './features/app-shell/loading-mark'
import { NotFoundScreen } from './features/app-shell/not-found-screen'
import { routeTree } from './route-tree.gen'

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
  defaultNotFoundComponent: NotFoundScreen,
  defaultErrorComponent: ErrorScreen,
  defaultPendingComponent: LoadingMark,
  defaultPendingMs: 0,
})

onSessionChangeElsewhere(() => router.invalidate())

onSessionExpired(() => router.invalidate())

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
  interface StaticDataRouteOption {
    title: string
  }
}

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root')

createRoot(root).render(
  <StrictMode>
    <QueryProvider>
      <RouterProvider router={router} />
    </QueryProvider>
  </StrictMode>,
)
