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
  // Why: DEC-WEB-020
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
  // Why: DEC-WEB-021
  defaultNotFoundComponent: NotFoundScreen,
  defaultErrorComponent: ErrorScreen,
  defaultPendingComponent: LoadingMark,
  defaultPendingMs: 0,
})

// Why: DEC-WEB-031
onSessionChangeElsewhere(() => router.invalidate())

// Why: DEC-WEB-056
onSessionExpired(() => router.invalidate())

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
  // Why: WEB-012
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
